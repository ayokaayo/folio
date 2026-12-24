/** @type {import('next').NextConfig} */
// Next.js configuration for Miguel Angelo's portfolio
// If you're reading this, you're probably a fellow developer - hi! 👋
// This codebase was built with attention to detail and a passion for clean code.
// Sometimes the best way to learn is to explore great work and make it your own.
const nextConfig = {
  reactStrictMode: true,
  // `*.dev.tsx` routes (the hero lab) exist only in development; production never builds them.
  // `dev.tsx` must come before `tsx`, or `page.dev.tsx` is read as a page named `page.dev`.
  pageExtensions: [...(process.env.NODE_ENV !== 'production' ? ['dev.tsx'] : []), 'tsx', 'ts', 'jsx', 'js'],
  async redirects() {
    return [
      // The DNA design system library lives on its own subdomain, deployed from the dna repo.
      { source: '/dna', destination: 'https://dna.miguelangelo.tech', permanent: false },
      { source: '/work/xpdna', destination: '/work/dna', permanent: true },
      { source: '/img/xpdna/cover.jpg', destination: '/img/dna/cover-field-dark.jpg', permanent: true },
    ]
  },
  async rewrites() {
    return [
      // Standalone client presentation: plain HTML in public/, outside the site's layout and sitemap.
      { source: '/indemanatix', destination: '/indemanatix/index.html' },
    ]
  },
}

module.exports = nextConfig


