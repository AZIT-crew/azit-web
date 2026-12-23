import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

/**
 * mock이 켜진 개발 모드 빌드를 만들어요.
 * 개발 서버(vite dev)는 첫 컴파일이 느리고 브라우저가 멈추는 일이 있어서,
 * 빌드 결과를 preview로 띄우는 쪽이 결과가 일정해요.
 * main.tsx는 import.meta.env.DEV일 때만 MSW를 켜므로 NODE_ENV=development로 빌드해요.
 */
export const buildMockApp = (
  repoRoot: string,
  outDir: string,
  apiUrlFallback?: string
): void => {
  execFileSync(
    'pnpm',
    [
      '--filter',
      'web',
      'exec',
      'vite',
      'build',
      '--mode',
      'development',
      '--outDir',
      outDir,
      '--emptyOutDir',
      '--logLevel',
      'error',
    ],
    {
      cwd: repoRoot,
      stdio: ['ignore', 'ignore', 'inherit'],
      env: {
        ...process.env,
        NODE_ENV: 'development',
        ...(apiUrlFallback ? { VITE_API_URL: apiUrlFallback } : {}),
      },
    }
  );
};

export interface PreviewServer {
  url: string;
  stop: () => void;
}

export const startPreview = async (
  repoRoot: string,
  outDir: string,
  port: number
): Promise<PreviewServer> => {
  const child: ChildProcess = spawn(
    'pnpm',
    [
      '--filter',
      'web',
      'exec',
      'vite',
      'preview',
      '--port',
      String(port),
      '--strictPort',
      '--outDir',
      outDir,
    ],
    { cwd: repoRoot, stdio: 'ignore', detached: true }
  );

  const url = `http://localhost:${port}`;
  const stop = () => {
    if (child.pid) {
      try {
        process.kill(-child.pid);
      } catch {
        // 이미 종료됨
      }
    }
  };

  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return { url, stop };
    } catch {
      // 아직 준비 안 됨
    }
    await sleep(500);
  }
  stop();
  throw new Error(`preview 서버가 ${port} 포트에서 30초 안에 뜨지 않았어요.`);
};
