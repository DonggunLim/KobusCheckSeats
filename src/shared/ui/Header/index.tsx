export function Header() {
  return (
    <header className="w-full shadow-sm bg-green-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-green-dark"
      >
        본문으로 건너뛰기
      </a>
      <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <h1 className="text-balance text-xl font-bold text-white sm:text-2xl">고속버스 빈자리 알림</h1>
        <p className="mt-1 text-sm text-white/90">
          코버스에 빈자리가 생기면 텔레그램으로 알려드립니다.
        </p>
      </div>
    </header>
  );
}
