// 2026-12 リブランド: 全ページを https://olune.jp へ恒久リダイレクトする。
// 上から順に評価されるため、個別ページの対応付け → 最後に全体をトップへ、の順で並べる。
// クエリ文字列（UTM・gclid など）はそのまま引き継がれる。
const NEW_ORIGIN = 'https://olune.jp'

const REDIRECT_MAP = [
  // 治療・料金
  ['/menu/mounjaro',                 '/medicine/mounjaro/'],
  ['/menu/isotretinoin',             '/medicine/isotretinoin/'],
  ['/menu/:path*',                   '/medicine/'],
  ['/price',                         '/price/'],
  ['/access',                        '/clinic/'],
  // 法務
  ['/legal/privacy',                 '/privacy/'],
  ['/legal/terms',                   '/terms/'],
  ['/legal/tokusho',                 '/legal/tokushoho/'],
  // コラム（新サイトに同じ記事は無いため、テーマが近いページへ）
  ['/column/:slug(.*mounjaro.*)',    '/medicine/mounjaro/'],
  ['/column/:slug(.*isotretinoin.*)', '/medicine/isotretinoin/'],
  ['/column/:slug(.*nikibi.*)',      '/medical/skin/'],
  ['/column/:path*',                 '/column/'],
  // LP（001 = 医療ダイエット、002 = ニキビ治療）
  // 001_2〜001_5 は下記のとおり旧ドメインのまま表示するので除外
  ['/lp/:slug(001_(?![2-5](?:/|$))\\d+)', '/medical/diet/'],
  // 002_01 は下記のとおり旧ドメインのまま表示するので除外
  ['/lp/:slug(002_(?!01(?:/|$))\\d+)',     '/medical/skin/'],
]

// /lp/002（お試しイソトレ）、/lp/002_01（イソトレ6ヶ月）、/lp/001_2〜/lp/001_5（医療ダイエット）、
// /lp2/sleep（睡眠のお悩みアンケート）だけは旧ドメインのまま表示する。
// public/lp/ に olune.jp の同名 LP のコピーを置いてあり、配下のアセットも含めてリダイレクト対象から外す。
// それ以外はすべてトップへ。
const CATCH_ALL_SOURCE = '/:path((?!(?:lp/(?:002(?:_01)?|001_[2-5])|lp2/sleep)(?:/|$)).*)'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // 末尾スラッシュ有無の正規化で1回余計にリダイレクトされるのを防ぐ
  skipTrailingSlashRedirect: true,
  async redirects() {
    const mapped = REDIRECT_MAP.flatMap(([source, destination]) => {
      const rule = { destination: `${NEW_ORIGIN}${destination}`, permanent: true }
      // 「:path*」で終わるルールは末尾スラッシュ付きも元から一致する
      return source.endsWith('*')
        ? [{ source, ...rule }]
        : [{ source, ...rule }, { source: `${source}/`, ...rule }]
    })
    return [...mapped, { source: CATCH_ALL_SOURCE, destination: `${NEW_ORIGIN}/`, permanent: true }]
  },
  async rewrites() {
    return [
      { source: '/lp/:slug', destination: '/lp/:slug/index.html' },
      { source: '/lp/:slug/', destination: '/lp/:slug/index.html' },
      { source: '/lp2/sleep', destination: '/lp2/sleep/index.html' },
      { source: '/lp2/sleep/', destination: '/lp2/sleep/index.html' },
    ]
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options',         value: 'DENY' },
          { key: 'Referrer-Policy',         value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        source: '/favicon.ico',
        headers: [
          { key: 'Cache-Control', value: 'no-cache' },
        ],
      },
    ]
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.microcms-assets.io' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 0,
  },
}

export default nextConfig
