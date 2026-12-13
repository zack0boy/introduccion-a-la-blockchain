// SPDX-License-Identifier: MIT
pragma solidity ^0.8.38;

/// @title Ficha Clínica Digital (laboratorio académico)
/// @notice Cada dirección crea, consulta y modifica su propia ficha con datos ficticios.
/// @dev USAR SOLO DATOS FICTICIOS. `private` y los modificadores de acceso no dan
///      confidencialidad: todo el estado on-chain es legible por cualquiera.
contract FichaClinica {
    /// @dev Datos de salud ficticios de un paciente.
    struct Ficha {
        string condiciones;   // descripción de condiciones médicas (ficticia)
        string tratamiento;   // descripción de tratamiento (ficticio)
        uint64 creadaEn;      // timestamp de creación; 0 => la ficha no existe
        uint64 actualizadaEn; // timestamp de la última modificación
    }

    /// @dev Dirección del paciente => su ficha.
    mapping(address => Ficha) private fichas;

    /// @notice Se emite al crear una ficha.
    event FichaCreada(address indexed paciente, uint64 creadaEn);

    /// @notice Se emite al modificar una ficha existente.
    event FichaActualizada(address indexed paciente, uint64 actualizadaEn);

    /// @notice Crea la ficha de quien llama. Solo una por dirección.
    /// @param condiciones Descripción ficticia de condiciones médicas.
    /// @param tratamiento Descripción ficticia de tratamiento.
    function crearFicha(string calldata condiciones, string calldata tratamiento) external {
        Ficha storage f = fichas[msg.sender];
        require(f.creadaEn == 0, "Ficha ya existe");
        uint64 ts = uint64(block.timestamp);
        f.condiciones = condiciones;
        f.tratamiento = tratamiento;
        f.creadaEn = ts;
        f.actualizadaEn = ts;
        emit FichaCreada(msg.sender, ts);
    }

    /// @notice Consulta la ficha asociada a la dirección llamadora.
    /// @dev Si aún no existe ficha NO revierte: devuelve existe=false, strings vacíos y
    ///      timestamps 0. Nota: al ser `view` en la cadena pública, cualquiera puede leer
    ///      el almacenamiento; esta función solo ofrece comodidad, no privacidad.
    /// @return existe true si la dirección llamadora tiene ficha.
    /// @return condiciones Condiciones registradas ("" si no hay ficha).
    /// @return tratamiento Tratamiento registrado ("" si no hay ficha).
    /// @return creadaEn Timestamp de creación (0 si no hay ficha).
    /// @return actualizadaEn Timestamp de última modificación (0 si no hay ficha).
    function obtenerMiFicha()
        external
        view
        returns (
            bool existe,
            string memory condiciones,
            string memory tratamiento,
            uint64 creadaEn,
            uint64 actualizadaEn
        )
    {
        Ficha storage f = fichas[msg.sender];
        return (f.creadaEn != 0, f.condiciones, f.tratamiento, f.creadaEn, f.actualizadaEn);
    }

    /// @notice Modifica la ficha de quien llama. Solo el propietario puede modificar la suya,
    ///         porque la ficha se identifica por msg.sender.
    /// @param condiciones Nuevas condiciones (ficticias).
    /// @param tratamiento Nuevo tratamiento (ficticio).
    function modificarFicha(string calldata condiciones, string calldata tratamiento) external {
        Ficha storage f = fichas[msg.sender];
        require(f.creadaEn != 0, "Ficha inexistente");
        uint64 ts = uint64(block.timestamp);
        f.condiciones = condiciones;
        f.tratamiento = tratamiento;
        f.actualizadaEn = ts;
        emit FichaActualizada(msg.sender, ts);
    }
}
