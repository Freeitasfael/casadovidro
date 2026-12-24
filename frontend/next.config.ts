import type { NextConfig } from "next";

// O painel é todo renderizado no navegador: vira um site estático (pasta out/),
// que no Render é grátis, não hiberna e não consome as horas da conta.
const nextConfig: NextConfig = {
  output: 'export',
};

export default nextConfig;
