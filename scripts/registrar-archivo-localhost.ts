import { readFileSync } from "node:fs";
import dotenv from "dotenv";
import { network } from "hardhat";

dotenv.config({ quiet: true });
const { ethers } = await network.connect();
const red = await ethers.provider.getNetwork();
if (red.chainId !== 31337n) throw new Error("Este script solo admite localhost (31337)");
const direccion = process.env.NOTARIO_LOCALHOST_ADDRESS;
if (!direccion || !ethers.isAddress(direccion)) {
  throw new Error("Completa NOTARIO_LOCALHOST_ADDRESS en .env");
}
const bytes = readFileSync("evidencia.txt");
const hash = ethers.keccak256(bytes);
const notario = await ethers.getContractAt("Notario", direccion);
const [, registradoEn] = await notario.obtener(hash);
console.log("Huella Keccak-256 del archivo:", hash);
if (registradoEn !== 0n) {
  console.log("Ya hay registro histórico; se evita una transacción duplicada.");
} else {
  const tx = await notario.registrar(hash);
  const recibo = await tx.wait();
  console.log("Hash de transacción:", tx.hash);
  console.log("Número de bloque:", recibo?.blockNumber);
  console.log("Gas usado:", recibo?.gasUsed.toString());
}
console.log("Vigente:", await notario.existe(hash));