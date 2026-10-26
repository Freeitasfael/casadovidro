import prisma from '../config/database';

async function updateCompany() {
  const settings = await prisma.companySettings.findFirst();
  if (settings) {
    await prisma.companySettings.update({
      where: { id: settings.id },
      data: {
        companyName: 'Casa do Vidro',
        logoUrl: '/logo.png',
      },
    });
    console.log('Company settings updated to Casa do Vidro!');
  } else {
    await prisma.companySettings.create({
      data: {
        companyName: 'Casa do Vidro',
        logoUrl: '/logo.png',
      },
    });
    console.log('Company settings created as Casa do Vidro!');
  }
}

updateCompany()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
