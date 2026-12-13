import dotenv from "dotenv";
dotenv.config({ quiet: true });
 
import { network } from "hardhat";
 
const { ethers } = await network.connect();
 
// Mantiene el tipo del contrato al cambiar de cuenta (connect() devuelve BaseContract).
function como<T extends { connect(r: any): any }>(c: T, s: any): T {
  return c.connect(s) as T;
}
const red = await ethers.provider.getNetwork();
if (red.chainId !== 31337n) throw new Error("Se esperaba localhost (31337)");
 
async function intentar(titulo: string, fn: () => Promise<any>) {
  try {
    const tx = await fn();
    await tx.wait();
    console.log(`${titulo}: OK`);
  } catch (e: any) {
    console.log(`${titulo}: revertido (esperado) ->`, e?.reason ?? e?.shortMessage ?? e?.message);
  }
}
 
async function main() {
  const address = process.env.FICHA_LOCALHOST_ADDRESS ?? "";
  if (!address) throw new Error("Define FICHA_LOCALHOST_ADDRESS en .env con la dirección desplegada.");
 
  const [, ana, beto] = await ethers.getSigners(); // cuentas nuevas: sin ficha previa
  const ficha = await ethers.getContractAt("FichaClinica", address);
  console.log("Contrato:", address);
  console.log("Ana :", await ana.getAddress());
  console.log("Beto:", await beto.getAddress());
 
  console.log("\nDEMO 1: consulta sin ficha (no revierte)");
  console.log(" Ana:", (await como(ficha, ana).obtenerMiFicha()).toString());
 
  console.log("\nDEMO 2: modificar ficha inexistente (debe fallar)");
  await intentar("Ana modifica sin ficha", () => como(ficha, ana).modificarFicha("x", "y"));
 
  console.log("\nDEMO 3: crear ficha de Ana y de Beto");
  await intentar("Ana crea", () => como(ficha, ana).crearFicha("Hipertensión ficticia", "Dieta ficticia"));
  await intentar("Beto crea", () => como(ficha, beto).crearFicha("Asma ficticia", "Inhalador ficticio"));
 
  console.log("\nDEMO 4: segunda creación de Ana (debe fallar)");
  await intentar("Ana crea otra vez", () => como(ficha, ana).crearFicha("otra", "otra"));
 
  console.log("\nDEMO 5: Ana modifica su ficha y se emite evento");
  const tx = await como(ficha, ana).modificarFicha("Hipertensión ficticia controlada", "Dieta y ejercicio ficticios");
  const recibo = await tx.wait();
  for (const log of recibo!.logs) {
    const ev = ficha.interface.parseLog(log as any);
    if (ev) console.log(" Evento:", ev.name, ev.args.toString());
  }
 
  console.log("\nDEMO 6: independencia entre cuentas");
  const fa = await como(ficha, ana).obtenerMiFicha();
  const fb = await como(ficha, beto).obtenerMiFicha();
  console.log(" Ana :", fa[1], "|", fa[2]);
  console.log(" Beto:", fb[1], "|", fb[2]);
}
 
await main();
 