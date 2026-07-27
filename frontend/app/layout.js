import '../styles/globals.css';
import AuthInitializer from '../components/AuthInitializer';

export const metadata = {
  title: 'Manufacturing ERP System - Order Processing & Production Management',
  description: 'Next.js Manufacturing ERP System with secure JWT authentication, RBAC, inventory tracking, production planning, quality control, and dispatch management.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthInitializer>{children}</AuthInitializer>
      </body>
    </html>
  );
}
