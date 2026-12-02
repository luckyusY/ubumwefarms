import { Fraunces, Figtree } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { SITE } from '@/lib/site';
import LanguageBar from '@/components/LanguageBar';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import BuyPopup from '@/components/BuyPopup';

const display = Fraunces({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const body = Figtree({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata = {
  title: { default: `${SITE.name} | Rabbits and fresh mushrooms`, template: `%s | ${SITE.name}` },
  description: 'Buy rabbits for eating or breeding, fresh mushrooms and other farm produce directly from Ubumwe Farms.',
};

export const viewport = { themeColor: '#1f4a33' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <LanguageBar />
        <Header />
        <main>{children}</main>
        <Footer />
        <BuyPopup />
        <FloatingWhatsApp />
      </body>
    </html>
  );
}
