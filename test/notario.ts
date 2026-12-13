import { network } from "hardhat";
import { expect } from "chai";

// Hardhat 3: obtenemos un HRE conectado y extraemos ethers
const { ethers } = await network.connect();

// Helper para hashear textos a bytes32 (keccak256 de UTF-8)
const h = (s: string) => ethers.keccak256(ethers.toUtf8Bytes(s));

describe("Notario", function () {
  it("registra un documento y 'existe' devuelve true", async function () {
    const [owner] = await ethers.getSigners();
    const c = await ethers.deployContract("Notario");

    const hash = h("doc-1");
    const tx = await c.registrar(hash);
    await tx.wait();

    expect(await c.existe(hash)).to.equal(true);

    const [autor, registradoEn, revocadoEn] = await c.obtener(hash);
    expect(autor).to.equal(await owner.getAddress());
    expect(registradoEn).to.be.greaterThan(0n);
    expect(revocadoEn).to.equal(0n);
  });

  it("impide registrar dos veces el mismo hash", async function () {
    const c = await ethers.deployContract("Notario");
    const hash = h("doc-duplicado");

    await (await c.registrar(hash)).wait();

    // Debe revertir con el mensaje definido en el contrato
    await expect(c.registrar(hash)).to.be.revertedWith("Ya registrado");
  });

  it("obtener() sobre hash inexistente devuelve (0x0, 0, 0) y existe() es false", async function () {
    const c = await ethers.deployContract("Notario");
    const hash = h("no-existe");

    expect(await c.existe(hash)).to.equal(false);

    const [autor, registradoEn, revocadoEn] = await c.obtener(hash);
    expect(autor).to.equal(ethers.ZeroAddress);
    expect(registradoEn).to.equal(0n);
    expect(revocadoEn).to.equal(0n);
  });

  it("solo el autor puede revocar; luego 'existe' pasa a false", async function () {
    const [owner, otro] = await ethers.getSigners();
    const c = await ethers.deployContract("Notario");
    const hash = h("doc-revocable");

    await (await c.registrar(hash)).wait();

    // Otro usuario no puede revocar
    await expect(c.connect(otro).revocar(hash)).to.be.revertedWith("Solo el autor puede revocar");

    // El autor sí puede revocar
    await (await c.connect(owner).revocar(hash)).wait();

    // Ya no debe considerarse vigente
    expect(await c.existe(hash)).to.equal(false);

    const [autor, registradoEn, revocadoEn] = await c.obtener(hash);
    expect(autor).to.equal(await owner.getAddress());
    expect(registradoEn).to.be.greaterThan(0n);
    expect(revocadoEn).to.be.greaterThan(0n);
  });

  it("no permite revocar algo no registrado ni revocar dos veces", async function () {
    const c = await ethers.deployContract("Notario");
    const hash = h("doc-x");

    // No registrado → error
    await expect(c.revocar(hash)).to.be.revertedWith("No registrado");

    // Registrar y revocar una vez
    await (await c.registrar(hash)).wait();
    await (await c.revocar(hash)).wait();

    // Segunda revocación → error
    await expect(c.revocar(hash)).to.be.revertedWith("Ya revocado");
  });

  it("mantiene registros independientes de dos cuentas", async function () {
    const [owner, otro] = await ethers.getSigners();
    const c = await ethers.deployContract("Notario");
    const a = h("A");
    const b = h("B");
    const cHash = h("C");

    await (await c.connect(owner).registrar(a)).wait();
    await (await c.connect(otro).registrar(b)).wait();
    await (await c.connect(owner).registrar(cHash)).wait();

    const [autorA] = await c.obtener(a);
    const [autorB] = await c.obtener(b);
    expect(autorA).to.equal(await owner.getAddress());
    expect(autorB).to.equal(await otro.getAddress());

    expect(await c.existe(a)).to.equal(true);
    expect(await c.existe(b)).to.equal(true);
    expect(await c.existe(cHash)).to.equal(true);

    // Revocamos uno y comprobamos independencia
    await (await c.connect(otro).revocar(b)).wait();

    expect(await c.existe(a)).to.equal(true);
    expect(await c.existe(b)).to.equal(false);
    expect(await c.existe(cHash)).to.equal(true);
  });

  it("emite Registrado y Revocado con los argumentos correctos", async function () {
    const [owner] = await ethers.getSigners();
    const c = await ethers.deployContract("Notario");
    const hash = h("doc-eventos");
    const autor = await owner.getAddress();

    const txRegistro = await c.registrar(hash);
    const reciboRegistro = await txRegistro.wait();
    if (!reciboRegistro) throw new Error("No hay recibo de registro");
    const bloqueRegistro = await ethers.provider.getBlock(reciboRegistro.blockNumber);
    if (!bloqueRegistro) throw new Error("No hay bloque de registro");
    await expect(txRegistro).to.emit(c, "Registrado")
      .withArgs(hash, autor, BigInt(bloqueRegistro.timestamp));

    const txRevocacion = await c.revocar(hash);
    const reciboRevocacion = await txRevocacion.wait();
    if (!reciboRevocacion) throw new Error("No hay recibo de revocación");
    const bloqueRevocacion = await ethers.provider.getBlock(reciboRevocacion.blockNumber);
    if (!bloqueRevocacion) throw new Error("No hay bloque de revocación");
    await expect(txRevocacion).to.emit(c, "Revocado")
      .withArgs(hash, autor, BigInt(bloqueRevocacion.timestamp));
  });
});