import dotenv from "dotenv";
dotenv.config();

import { network } from "hardhat";

// Obtenemos HRE conectado y extraemos ethers (v6)
const { ethers } = await network.connect();
const red = await ethers.provider.getNetwork();
if (red.chainId !== 31337n) throw new Error("Se esperaba localhost (31337)");

// Helper: hash de texto a bytes32 (keccak256 sobre UTF-8)
const h = (s: string) => ethers.keccak256(ethers.toUtf8Bytes(s));

async function main() {
  // Dirección del contrato Notario ya desplegado
  const address =
    process.env.NOTARIO_LOCALHOST_ADDRESS ?? "";

  if (!address) {
    throw new Error(
      "Debes definir NOTARIO_LOCALHOST_ADDRESS con la dirección del contrato Notario desplegado."
    );
  }

  console.log("Usando Notario en:", address);

  // Obtenemos una instancia del contrato en esa dirección
  const notario = await ethers.getContractAt("Notario", address);

  const [owner, otro] = await ethers.getSigners();
  console.log("Owner:", await owner.getAddress());
  console.log("Otro :", await otro.getAddress());

  // DEMO 1: registrar y consultar
  const hashDoc1 = h("demo-doc-1");
  console.log("\nDEMO 1: registrar demo-doc-1");

  const tx1 = await notario.registrar(hashDoc1);
  await tx1.wait();
  console.log("Tx registro hashDoc1:", tx1.hash);

  console.log("existe(hashDoc1):", await notario.existe(hashDoc1));
  const [autor1, reg1, rev1] = await notario.obtener(hashDoc1);
  console.log("obtener(hashDoc1):");
  console.log("  autor       :", autor1);
  console.log("  registradoEn:", reg1.toString());
  console.log("  revocadoEn  :", rev1.toString());

  // DEMO 2: intento de doble registro
  console.log("\nDEMO 2: doble registro (debe fallar)");
  try {
    const tx2 = await notario.registrar(hashDoc1);
    await tx2.wait();
  } catch (e: any) {
    console.log("Doble registro revertido (como se esperaba):");
    console.log("  mensaje:", e?.reason ?? e?.message);
  }

  // DEMO 3: revocación por otra cuenta (debe fallar)
  console.log("\nDEMO 3: otro usuario intenta revocar (debe fallar)");
  try {
    const tx3 = await notario.connect(otro).revocar(hashDoc1);
    await tx3.wait();
  } catch (e: any) {
    console.log("Revocación no autorizada revertida (OK):");
    console.log("  mensaje:", e?.reason ?? e?.message);
  }

  // DEMO 4: revocación por el autor
  console.log("\nDEMO 4: autor revoca el documento");
  const tx4 = await notario.connect(owner).revocar(hashDoc1);
  await tx4.wait();
  console.log("Tx revocación:", tx4.hash);

  console.log("existe(hashDoc1) después de revocar:", await notario.existe(hashDoc1));
  const [autor2, reg2, rev2] = await notario.obtener(hashDoc1);
  console.log("obtener(hashDoc1) tras revocación:");
  console.log("  autor       :", autor2);
  console.log("  registradoEn:", reg2.toString());
  console.log("  revocadoEn  :", rev2.toString());

  // DEMO 5: varios documentos en paralelo
  console.log("\nDEMO 5: varios hashes independientes");
  const ha = h("A");
  const hb = h("B");
  const hc = h("C");

  await (await notario.registrar(ha)).wait();
  await (await notario.registrar(hb)).wait();
  await (await notario.registrar(hc)).wait();

  console.log("existe(A):", await notario.existe(ha));
  console.log("existe(B):", await notario.existe(hb));
  console.log("existe(C):", await notario.existe(hc));

  console.log("Revocando solo B...");
  await (await notario.revocar(hb)).wait();

  console.log("existe(A):", await notario.existe(ha));
  console.log("existe(B):", await notario.existe(hb));
  console.log("existe(C):", await notario.existe(hc));
}

await main();