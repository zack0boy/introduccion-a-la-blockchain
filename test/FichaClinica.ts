import { network } from "hardhat";
import { expect } from "chai";
 
const { ethers } = await network.connect();
 
// Mantiene el tipo del contrato al cambiar de cuenta (connect() devuelve BaseContract).
function como<T extends { connect(r: any): any }>(c: T, s: any): T {
  return c.connect(s) as T;
}
 
describe("FichaClinica", function () {
  it("crea una ficha y la consulta", async function () {
    const [paciente] = await ethers.getSigners();
    const c = await ethers.deployContract("FichaClinica");
    await (await c.crearFicha("Condición ficticia A", "Tratamiento ficticio A")).wait();
 
    const [existe, cond, trat, creada, actualizada] = await c.obtenerMiFicha();
    expect(existe).to.equal(true);
    expect(cond).to.equal("Condición ficticia A");
    expect(trat).to.equal("Tratamiento ficticio A");
    expect(creada).to.be.greaterThan(0n);
    expect(actualizada).to.equal(creada);
    expect(await paciente.getAddress()).to.be.properAddress;
  });
 
  it("rechaza una segunda creación para la misma dirección", async function () {
    const c = await ethers.deployContract("FichaClinica");
    await (await c.crearFicha("c", "t")).wait();
    await expect(c.crearFicha("c2", "t2")).to.be.revertedWith("Ficha ya existe");
  });
 
  it("consultar sin ficha devuelve existe=false y valores vacíos (sin revertir)", async function () {
    const c = await ethers.deployContract("FichaClinica");
    const [existe, cond, trat, creada, actualizada] = await c.obtenerMiFicha();
    expect(existe).to.equal(false);
    expect(cond).to.equal("");
    expect(trat).to.equal("");
    expect(creada).to.equal(0n);
    expect(actualizada).to.equal(0n);
  });
 
  it("modifica la propia ficha y conserva creadaEn", async function () {
    const c = await ethers.deployContract("FichaClinica");
    await (await c.crearFicha("antes", "antes")).wait();
    const [, , , creada] = await c.obtenerMiFicha();
 
    await (await c.modificarFicha("después", "nuevo tratamiento")).wait();
    const [existe, cond, trat, creada2, actualizada2] = await c.obtenerMiFicha();
    expect(existe).to.equal(true);
    expect(cond).to.equal("después");
    expect(trat).to.equal("nuevo tratamiento");
    expect(creada2).to.equal(creada);
    expect(actualizada2).to.be.greaterThanOrEqual(creada);
  });
 
  it("rechaza modificar una ficha inexistente", async function () {
    const c = await ethers.deployContract("FichaClinica");
    await expect(c.modificarFicha("x", "y")).to.be.revertedWith("Ficha inexistente");
  });
 
  it("mantiene fichas independientes entre dos cuentas", async function () {
    const [a, b] = await ethers.getSigners();
    const c = await ethers.deployContract("FichaClinica");
    await (await como(c, a).crearFicha("cond A", "trat A")).wait();
 
    // B aún no tiene ficha, aunque A sí
    expect((await como(c, b).obtenerMiFicha())[0]).to.equal(false);
    // B no puede modificar (no es dueño de ninguna ficha)
    await expect(como(c, b).modificarFicha("hack", "hack")).to.be.revertedWith("Ficha inexistente");
 
    await (await como(c, b).crearFicha("cond B", "trat B")).wait();
    await (await como(c, b).modificarFicha("cond B2", "trat B2")).wait();
 
    const fa = await como(c, a).obtenerMiFicha();
    const fb = await como(c, b).obtenerMiFicha();
    expect(fa[1]).to.equal("cond A");
    expect(fb[1]).to.equal("cond B2");
  });
 
  it("emite FichaActualizada con los argumentos correctos", async function () {
    const [paciente] = await ethers.getSigners();
    const c = await ethers.deployContract("FichaClinica");
    await (await c.crearFicha("c", "t")).wait();
 
    const tx = await c.modificarFicha("c2", "t2");
    const recibo = await tx.wait();
    const bloque = await ethers.provider.getBlock(recibo!.blockNumber);
    await expect(tx)
      .to.emit(c, "FichaActualizada")
      .withArgs(await paciente.getAddress(), BigInt(bloque!.timestamp));
  });
 
  it("emite FichaCreada al crear", async function () {
    const [paciente] = await ethers.getSigners();
    const c = await ethers.deployContract("FichaClinica");
    await expect(c.crearFicha("c", "t"))
      .to.emit(c, "FichaCreada");
    expect(await paciente.getAddress()).to.be.properAddress;
  });
});
 