import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Brand } from '@/components/shell/brand';
import { InstallApp } from '@/components/features/install-app';

export const metadata: Metadata = {
  title: 'Install the app',
  description: 'Add DIU Connect to your home screen on Android, iPhone or desktop.',
};

export default function InstallPage() {
  return (
    <>
      <header className="site-header">
        <div className="page-width header-content">
          <Brand />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="page-width py-8 sm:py-12">
        <div className="mx-auto max-w-2xl space-y-6">
          <Link className="site-link" href="/dashboard">
            Back to DIU Connect
          </Link>
          <section className="member-panel space-y-5">
            <div className="flex items-center gap-4">
              <Image
                src="/icons/icon-192.png"
                alt=""
                width={72}
                height={72}
                className="rounded-2xl border border-border"
              />
              <div>
                <h1>DIU Connect, on your home screen</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Your DIU community. One tap away.
                </p>
              </div>
            </div>
            <p>
              Open your feed, find opportunities and stay connected in a dedicated app window. Use
              the same account you use on the website.
            </p>
            <InstallApp />
          </section>
          <section className="member-panel space-y-4" aria-labelledby="android-apk-title">
            <h2 id="android-apk-title">Android APK</h2>
            <p>
              Install the Android app directly on your phone. Use your existing DIU Connect account,
              with the same feed, messages and photo uploads.
            </p>
            <a
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
              href="/downloads/diu-connect-v1.0.0.apk"
              download
            >
              Download Android APK
            </a>
            <p className="text-sm text-muted-foreground">
              Version 1.0.0 · Android 8.0 or later · Internet required
            </p>
          </section>
          <section className="member-panel space-y-5" aria-labelledby="install-steps-title">
            <h2 id="install-steps-title">Install on your device</h2>
            <div className="space-y-2">
              <h3 className="font-semibold">Android</h3>
              <p>
                Open this website in Chrome or Brave. Tap the browser menu (⋮), choose{' '}
                <strong>Install app</strong> or <strong>Add to Home screen</strong>, then confirm.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold">iPhone or iPad</h3>
              <p>
                Open this website in Safari. Tap <strong>Share</strong>, then{' '}
                <strong>Add to Home Screen</strong>. If shown, turn on{' '}
                <strong>Open as Web App</strong>, then tap <strong>Add</strong>.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold">Computer</h3>
              <p>
                Open this website in Chrome, Edge or Brave and use the install option in the address
                bar or browser menu.
              </p>
            </div>
            <p className="border-t border-border pt-4 text-sm text-muted-foreground">
              An internet connection is needed for your feed, messages and uploads. The app shows an
              offline screen when you cannot connect. Private content is not cached for offline
              access.
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
