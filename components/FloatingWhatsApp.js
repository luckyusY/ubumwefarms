'use client';
import { usePathname } from 'next/navigation';
import { SITE, whatsappLink } from '@/lib/site';
import { WhatsAppIcon } from '@/components/Icons';

// The round WhatsApp button for customers. Hidden in the admin, where it would cover buttons.
export default function FloatingWhatsApp() {
  const pathname = usePathname();
  if (pathname.startsWith('/admin')) return null;
  return (
    <a
      className="wa-float"
      href={whatsappLink(`Hello ${SITE.name}, I would like to ask about your rabbits and mushrooms.`)}
      target="_blank"
      rel="noopener noreferrer"
    >
      <WhatsAppIcon aria-hidden /> WhatsApp
    </a>
  );
}
