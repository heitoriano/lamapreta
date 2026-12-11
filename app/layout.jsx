import './globals.css';

export const metadata = {
  title: 'Gestão da Recria',
  description: 'Controle de compra, recria, rateio e vendas de gado',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
