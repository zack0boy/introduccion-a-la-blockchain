import { readFileSync } from "node:fs";
import dotenv from "dotenv";
import { network } from "hardhat";

dotenv.config({ quiet: true });
const { ethers } = await network.connect();
const red = await ethers.provider.getNetwork();
if (red.chainId !== 31337n) throw new Error("Se esperaba localhost (31337)");
const direccion = process.env.NOTARIO_LOCALHOST_ADDRESS;
if (!direccion || !ethers.isAddress(direccion)) {
  throw new Error("Dirección del contrato inválida en .env");
}
const bytes = readFileSync("evidencia.txt");
const hash = ethers.keccak256(bytes);
const contrato = await ethers.getContractAt("Notario", direccion);
const [registrante, registradoEn, revocadoEn] = await contrato.obtener(hash);
console.log("Hash calculado:", hash);
console.log("Registro histórico:", registradoEn !== 0n);
console.log("Registrante:", registrante);
console.log("Registrado en (Unix):", registradoEn.toString());
console.log("Revocado en (Unix):", revocadoEn.toString());
console.log("Vigente:", await contrato.existe(hash));
if (registradoEn > 0n) {
  console.log("Fecha del bloque (UTC):", new Date(Number(registradoEn) * 1000).toISOString());
}