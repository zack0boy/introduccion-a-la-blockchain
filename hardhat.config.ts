import dotenv from "dotenv";
import hardhatToolboxMochaEthers from "@nomicfoundation/hardhat-toolbox-mocha-ethers"
import {configVariable, defineConfig} from "hardhat/config";

dotenv.config({ quiet:true});

export default defineConfig({
    plugins:[hardhatToolboxMochaEthers],
    solidity: {
        profiles:{
            default:{
                version:"0.8.38",
                settings:{evmVersion:"shanghai"},
            },
            production:{
                version:"0.8.38",
                settings:{
                    evmVersion: "shanghai",
                    optimizer: {enabled:true,runs:200},
                },
            },
        },
    },
    networks:{
        hardhatMainnet:{ type:"edr-simulated", chainType:"l1"},
        localhost:{
            type: "http",
            chainType:"l1",
            chainId:11155111,
            url:configVariable("SEPOLIA_RPC-URL"),
            accounts: [configVariable("SEPOLIA_PRIVATE_KEY")],
        },
    },
});