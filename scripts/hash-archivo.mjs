import { readFileSync } from "node:fs";
import { keccak256 } from "ethers";

const archivo = process.argv[2];
if (!archivo) {
  console.error('Uso: node scripts/hash-archivo.mjs "ruta/al/documento"');
  process.exitCode = 1;
} else {
  const bytes = readFileSync(archivo);
  console.log("Archivo:", archivo);
  console.log("Bytes:", bytes.length);
  console.log("Keccak-256:", keccak256(bytes));
}