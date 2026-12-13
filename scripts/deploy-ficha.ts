import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const net = await ethers.provider.getNetwork();
  if (net.chainId !== 31337n) throw new Error("Se esperaba localhost (31337)");
  console.log(`Red: ${net.name} (chainId ${net.chainId})`);

  const ficha = await ethers.deployContract("FichaClinica");
  await ficha.waitForDeployment();
  const address = await ficha.getAddress();
  console.log("FichaClinica desplegado en:", address);

  // Comprobación funcional con datos ficticios
  await (await ficha.crearFicha("Condición ficticia de prueba", "Tratamiento ficticio de prueba")).wait();
  const [existe] = await ficha.obtenerMiFicha();
  console.log("Comprobación: ficha creada para el desplegador:", existe);
  console.log("\nCopia esta dirección en .env como FICHA_LOCALHOST_ADDRESS=" + address);
}

await main();
