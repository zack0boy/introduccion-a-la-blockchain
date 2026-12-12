import { network } from "hardhat";
import { expect } from "chai"
import { hash } from "crypto";



// hardhat 3: obtenemos  un HRE conenctado y extraemos ethers
const { ethers } = await network.connect();

// helper para hahsear textos a bytes32 (keccack256 de UTF-8)
const h = (s: string) => ethers.keccak256(ethers.toUtf8Bytes(s));

describe("Notario", function(){
    it("registra un documento y 'existe' devuelve true", async function () {
        const [owner] = await ethers.getSigners();
        const c = await ethers.deployContract("Notario");
        
        const hash = h("doc-1");
        const tx = await c.registrar(hash);
        await tx.wait();

        expect(await c.existe(hash)).to.equal(true);

        const [autor, registradoEn,revocadoEn] = await c.obtener(hash);
        expect(autor).to.equal(await owner.getAddress());
        expect(registradoEn).to.be.greaterThan(0n);
        expect(revocadoEn).to.be.equal(0n);
        
    });

    it("impide registrar dos veces el mismo hash",async function(){
        const c = await ethers.deployContract("Notario");
        const hash = h("doc-duplicado");
        
        await (await c.registrar(hash)).wait();

        //Debe revertir con el mensaje definido en el contrato
        await expect(c.registrar(hash)).to.be.revertedWith("ya registrado");
    });

    it("obtener() sobre hash inexistente delvuelve (0x0, 0, 0) y existe() es false",async function(){
        const c = await ethers.deployContract("Notario");
        const hash = h("no-existe");
        
        expect(await c.existe(hash)).to.equal(false);
        
        const [autor, registradoEn,revocadoEn] = await c.obtener(hash);
        expect(autor).to.equal(ethers.ZeroAddress);
        expect(registradoEn).to.be.equal(0n);
        expect(revocadoEn).to.be.equal(0n);
    });

    it("solo el autor puede revocar; luego 'existe' pasa a false",async function(){
        const [owner,otro] = await ethers.getSigners();
        const c = await ethers.deployContract("Notario");
        const hash = h("doc-revocado");

        await (await c.registrar(hash)).wait();
        
        //otro usuario no puede revocar 
        await expect(c.connect(otro).revocar(hash)).to.be.revertedWith("solo el autor puede revocar");
        
        // el autor si puede revocar
        await (await c.connect(owner).revocar(hash)).wait();

        // ya no debe considerarse vigente 
        expect(await c.existe(hash)).to.equal(false);
        
        const [autor, registradoEn,revocadoEn] = await c.obtener(hash);
        expect(autor).to.equal(await owner.getAddress());
        expect(registradoEn).to.be.greaterThan(0n);
        expect(revocadoEn).to.be.greaterThan(0n);
    });

    it("no permite revocar algo no registrado ni revocar dos veces",async function(){
        const c = await ethers.deployContract("Notario");
        const hash = h("doc-x");
        
        //no registrado --> error
        await expect(c.revocar(hash)).to.be.revertedWith("no registrado");
        
        //registra y verifica una vez
        await(await c.registrar(hash)).wait();
        await(await c.revocar(hash)).wait();
        
        //segunda revocacion --> error
        await expect(c.revocar(hash)).to.be.revertedWith("ya revocado");

        
        expect(await c.existe(hash)).to.equal(false);
    });
    it("permite multiple registro distintos en paralelo",async function(){
        const c = await ethers.deployContract("Notario");
        const a = h("A");
        const b = h("B");
        const cHash = h("c");
        
        await (await c.registrar(a)).wait();
        await (await c.registrar(b)).wait();
        await (await c.registrar(cHash)).wait();

        expect(await c.existe(a)).to.equal(true);
        expect(await c.existe(b)).to.equal(true);
        expect(await c.existe(cHash)).to.equal(true);

        //revocamos uno y comprobamos independencia
        await (await c.revocar(b)).wait();

        expect(await c.existe(a)).to.equal(true);
        expect(await c.existe(b)).to.equal(false);
        expect(await c.existe(cHash)).to.equal(true);



    });

});