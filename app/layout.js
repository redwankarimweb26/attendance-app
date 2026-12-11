import './globals.css';
export const metadata = { title: 'হাজিরা ও লোকেশন', description: 'কর্মচারী হাজিরা ও লাইভ লোকেশন' };
export const viewport = { width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}
