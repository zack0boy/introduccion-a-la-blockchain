import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  // Información de la red
  const net = await ethers.provider.getNetwork();
  if (net.chainId !== 31337n) throw new Error("Se esperaba localhost (31337)");
  console.log(`Red: ${net.name} (chainId ${net.chainId})`);

  // Despliegue
  const notario = await ethers.deployContract("Notario");
  await notario.waitForDeployment();

  const address = await notario.getAddress();
  console.log("Notario desplegado en:", address);

  // Sanity check de lectura
  const exampleDoc = ethers.keccak256(ethers.toUtf8Bytes("example-doc"));
  await (await notario.registrar(exampleDoc)).wait();
  console.log("Sanity check de lectura: existe(example-doc):", await notario.existe(exampleDoc));
}

await main();