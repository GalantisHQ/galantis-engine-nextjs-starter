const repository = 'https://github.com/GalantisHQ/galantis-engine-nextjs-starter'

export const links = {
  repository,
  console: 'https://console.engine.galantis.com',
  webhooks: 'https://www.galantis.com/engine/messaging/guides/webhooks',
  docs: 'https://www.galantis.com/engine/messaging/start/nextjs',
  deploy: `https://vercel.com/new/clone?${new URLSearchParams({
    'repository-url': repository,
    'project-name': 'galantis-nextjs-starter',
    'repository-name': 'galantis-nextjs-starter',
    env: 'GALANTIS_API_KEY',
    envDescription: 'Your sandbox key of Galantis Engine. You get one when you sign up.',
    envLink: 'https://www.galantis.com/engine/messaging/guides/sandbox',
  })}`,
}
