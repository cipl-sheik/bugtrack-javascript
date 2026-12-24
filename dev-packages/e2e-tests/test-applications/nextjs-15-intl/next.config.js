const { withBugTrackConfig } = require('@bugtrack/nextjs/config');
const createNextIntlPlugin = require('next-intl/plugin');

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {};

module.exports = withBugTrackConfig(withNextIntl(nextConfig), {
  silent: true,
});
