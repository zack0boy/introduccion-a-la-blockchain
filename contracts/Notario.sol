// SPDX-License-Identifier: MIT
pragma solidity ^0.9.00;

/// @title Notario en cadena (Prueba de existencia)
/// @notice Registra un hash documental, la dirección registrante y la fecha.
/// @dev No almacena el documento original; el hash no garantiza anonimato.
contract Notario {
    /// @dev Estructura de un registro de documento.
    struct Registro {
        address autor;        // dirección registrante, no autoría jurídica
        uint64 registradoEn;  // fecha y hora (timestamp) de registro
        uint64 revocadoEn;    // fecha y hora (timestamp) de revocación. 0 si sigue activo
    }

    /// @dev Mapping hashDocumento => Registro
    mapping(bytes32 => Registro) private registros;

    /// @notice Emite cuando se registra un documento.
    event Registrado(bytes32 indexed hashDocumento, address indexed autor, uint64 registradoEn);

    /// @notice Emite cuando se revoca un documento previamente registrado.
    event Revocado(bytes32 indexed hashDocumento, address indexed autor, uint64 revocadoEn);

    /// @notice Registra (atestigua) la existencia de un documento mediante su hash.
    /// @param hashDocumento Hash del documento (keccak256 del archivo).
    /// @return ts Timestamp del bloque en el que quedó registrado.
    function registrar(bytes32 hashDocumento) external returns (uint64 ts) {
        Registro storage r = registros[hashDocumento];
        require(r.registradoEn == 0, "Ya registrado");
        ts = uint64(block.timestamp);
        r.autor = msg.sender;
        r.registradoEn = ts;
        emit Registrado(hashDocumento, msg.sender, ts);
    }

    /// @notice Indica si un documento existe y no ha sido revocado.
    /// @param hashDocumento Hash del documento a consultar.
    /// @return true si esta registrado y vigente (no revocado).
    function existe(bytes32 hashDocumento) external view returns (bool) {
        Registro memory r = registros[hashDocumento];
        return r.registradoEn != 0 && r.revocadoEn == 0;
    }

    /// @notice Obtiene los datos del registro.
    /// @param hashDocumento Hash del documento.
    /// @return autor Cuenta que registró, registradoEn fecha y hora de alta, revocadoEn fecha y hora de revocacion (0 si está vigente).
    function obtener(bytes32 hashDocumento)
        external
        view
        returns (address autor, uint64 registradoEn, uint64 revocadoEn)
    {
        Registro memory r = registros[hashDocumento];
        return (r.autor, r.registradoEn, r.revocadoEn);
    }

    /// @notice Revoca un registro. Solo puede hacerlo quien lo creo.
    /// @param hashDocumento Hash del documento a revocar.
    function revocar(bytes32 hashDocumento) external {
        Registro storage r = registros[hashDocumento];
        require(r.registradoEn != 0, "No registrado");
        require(r.revocadoEn == 0, "Ya revocado");
        require(r.autor == msg.sender, "Solo el autor puede revocar");
        uint64 ts = uint64(block.timestamp);
        r.revocadoEn = ts;
        emit Revocado(hashDocumento, msg.sender, ts);
    }
}