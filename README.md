<h1 align="center">MVK Save Editor</h1>

<p align="center">
  <b>Editor de partidas de GTA VI (modo historia) · GTA VI story-mode save editor</b><br>
  <sub>Windows · GPL-3.0 · versión / version 1.51.0</sub>
</p>

<p align="center">
  <img src="docs/media/mvk-home.png" alt="MVK Save Editor" width="100%">
</p>

> **Versión modificada no oficial / Unofficial modified version.**
> MVK Save Editor es una versión modificada de Save Garage y **no es la versión oficial**. NotHGM no la hace, no la
> revisa ni da soporte. / MVK Save Editor is a modified version of Save Garage and **not the official one**. NotHGM does
> not make, check or support it.
>
> Based on Save Garage by NotHGM (https://github.com/NotHGM/save-garage)

---

## Español

MVK Save Editor es una aplicación de escritorio para Windows que edita partidas del modo historia de **GTA VI**:
personaje, dinero, vehículos y garaje, equipo y armas, mundo y mapa. Funciona con una ventana propia (Microsoft Edge
WebView2) y con una interfaz nueva dividida en seis áreas: Partida, Personaje, Vehículos, Equipo, Mundo y Sistema.

### Instalación

1. Descarga `MVKSaveEditor-Setup.exe` desde [Releases](../../releases/latest).
2. Ejecútalo. Elige idioma (español o inglés) y carpeta, y acepta la licencia GPL.
3. Si falta Microsoft Edge WebView2, el instalador lo instala por ti.
4. Abre **MVK Save Editor** desde el menú Inicio.

Actualizar: ejecuta el instalador nuevo encima. Tus datos viven en `%LOCALAPPDATA%\MVKSaveEditor` y se conservan al
actualizar y al desinstalar.

### Uso básico

1. **Haz siempre una copia de seguridad** de tu partida antes de editar.
2. En *Partida*, abre una carpeta con un guardado descifrado compatible o conecta tu PS5.
3. Edita lo que quieras en las demás áreas y pulsa guardar.
4. Devuelve la partida a la consola o cárgala en el juego.

Los flujos de PS5, Xbox y GarlicSaves son los del proyecto original. Para el funcionamiento detallado de esas
partes consulta la documentación de [Save Garage](https://github.com/NotHGM/save-garage).

### Estado conocido

- El flujo real con PS5 no está probado de extremo a extremo en esta versión.
- «Copiar a otras partidas» necesita al menos dos ranuras.
- Los flujos de Xbox de la interfaz clásica no están portados a la interfaz nueva.
- Las actualizaciones automáticas están desactivadas: se actualiza con el instalador.

### Compilar

```
scripts\build_windows.bat      # compila build_out\dist\MVKSaveEditor
scripts\build_installer.bat    # genera el instalador y lo copia al Escritorio (necesita Inno Setup 6.7+)
```

Requiere Python 3.13 y `requirements.txt`. Para ejecutar desde el código: `python engine\main.py`.

## English

MVK Save Editor is a Windows desktop app that edits **GTA VI** story-mode saves: character, money, vehicles and garage,
loadout and weapons, world and map. It runs in its own window (Microsoft Edge WebView2) with a new interface split into
six areas: Save, Character, Vehicles, Loadout, World and System.

### Install

1. Download `MVKSaveEditor-Setup.exe` from [Releases](../../releases/latest).
2. Run it, choose the language (Spanish or English) and folder, and accept the GPL licence.
3. If Microsoft Edge WebView2 is missing, the installer installs it.
4. Start **MVK Save Editor** from the Start menu.

To update, run the newer installer over the old one. Your data lives in `%LOCALAPPDATA%\MVKSaveEditor` and is kept on
update and uninstall.

### Basic use

1. **Always back up your save** before editing.
2. In *Save*, open a folder with a compatible decrypted save, or connect your PS5.
3. Edit in the other areas and save.
4. Send the save back to the console or load it in the game.

The PS5, Xbox and GarlicSaves flows come from the original project; see the
[Save Garage](https://github.com/NotHGM/save-garage) documentation for details on those parts.

### Known state

- The real PS5 flow has not been tested end to end in this version.
- "Copy to other saves" needs at least two slots.
- The classic interface's Xbox flows are not ported to the new interface.
- Automatic updates are disabled: update with the installer.

### Build

```
scripts\build_windows.bat      # builds build_out\dist\MVKSaveEditor
scripts\build_installer.bat    # builds the installer and copies it to the Desktop (needs Inno Setup 6.7+)
```

Needs Python 3.13 and `requirements.txt`. To run from source: `python engine\main.py`.

---

## Licencia, créditos y avisos / Licence, credits and notices

- Licencia / Licence: **GNU GPL v3** con los términos adicionales de [`NOTICE`](NOTICE) / with the additional terms in
  [`NOTICE`](NOTICE). Código fuente completo en este repositorio y en `source\` dentro de la instalación / full source in
  this repository and in `source\` inside the installation.
- Créditos del código y de terceros / Code and third-party credits: [`CREDITS.md`](CREDITS.md),
  [`installer/THIRD-PARTY.txt`](installer/THIRD-PARTY.txt).
- Las imágenes de GTA VI son © Rockstar Games / Take-Two Interactive, se usan en una herramienta de aficionados y no
  están cubiertas por la GPL. Este proyecto no está hecho, aprobado ni respaldado por Rockstar Games ni Take-Two. /
  The GTA VI artwork is © Rockstar Games / Take-Two Interactive, used in a fan-made tool and not covered by the GPL.
  This project is not made, approved or endorsed by Rockstar Games or Take-Two. See [`NOTICE`](NOTICE).
- Los nombres «Save Garage» y «NotHGM» no se usan para pedir dinero. / The names "Save Garage" and "NotHGM" are not
  used to ask for money. The original's support page: https://savegarage.dev/support
