# Contribuir a MVK Save Editor / Contributing to MVK Save Editor

Gracias por querer ayudar. MVK Save Editor es un editor gratuito y de código abierto para partidas del modo historia de
GTA VI, y mejora porque los jugadores cuentan qué funciona, qué no, y envían arreglos. /
Thanks for wanting to help. MVK Save Editor is a free, open-source editor for GTA VI story-mode saves, and it gets
better because players report what works, what doesn't, and send fixes.

## Reportar un problema o pedir una función / Reporting a problem or asking for a feature

- Usa los [formularios de incidencias](../../issues/new/choose): piden la versión, de dónde viene la partida y qué paso
  falló, que suele bastar para encontrar la causa. / Use the [issue forms](../../issues/new/choose): they ask for the
  version, where the save is from and which step went wrong, which is usually enough to find the cause.
- También puedes preguntar en el [Discord de MVK Studio](https://discord.gg/6ttPXmWQd). / You can also ask on the
  [MVK Studio Discord](https://discord.gg/6ttPXmWQd).
- **Nunca adjuntes una partida ni una copia de seguridad.** Una partida de GTA VI guarda el ID de tu cuenta de
  PlayStation. Si hace falta una, se pedirá en privado. Oculta los nombres de cuenta en las capturas. /
  **Never attach a save file or a backup.** A GTA VI save holds your PlayStation account ID. If one is needed it will be
  asked for privately. Hide account names in screenshots.
- Un problema de seguridad va por [SECURITY.md](SECURITY.md), no por una incidencia pública. / A security problem goes
  through [SECURITY.md](SECURITY.md), not a public issue.

## Pull requests

- **Un tema por pull request.** Los cambios grandes se acuerdan antes en una incidencia. / **One topic per pull
  request.** Larger changes are easier to agree on in an issue first.
- **Solo modo historia.** Nada de GTA Online, trofeos ni datos de PSN. / **Story mode only.** Nothing for GTA Online,
  trophies or PSN data.
- **Cambios como los que escribe el juego.** Un cambio que escribe filas o valores que ninguna partida del juego tiene
  necesita pruebas con partidas reales y se ofrece como experimental hasta que se cargue en una consola. /
  **Edits that match what the game writes.** A change that writes rows or values no game-written save has needs
  evidence from real saves, and is offered as experimental until it has been loaded on a console.
- **Sin partidas, copias, nombres de cuenta ni IDs** en el código, los tests, las capturas o la descripción. / **No save
  files, backups, account names or IDs** in the code, tests, screenshots or the description.
- **Tests:** ejecuta `python -m unittest discover -s tests` y di qué probaste, con qué partidas y si se cargó en una
  consola. Decir claramente qué no se probó está bien. / run `python -m unittest discover -s tests` and say what you
  tested, on which saves, and whether it was loaded on a console. Saying plainly what wasn't tested is fine.
- **Textos de la interfaz:** basta con español o inglés; el resto de idiomas se puede dejar al mantenedor. / **Text in
  the interface:** Spanish or English is enough; the other languages can be left to the maintainer.
- **Código de otros proyectos:** di de dónde viene y con qué licencia, para conservar su aviso. / **Code from other
  projects:** say where it comes from and under which licence, so its notice can be kept.

## Ejecutar desde el código / Running it from source

- Windows: `scripts\run_from_source.bat`, o / or `python engine\main.py` (Python 3.13 y / and `requirements.txt`).

## Créditos / Credit

Quien aporte un pull request, un reporte o una investigación que entre en una versión aparece en las notas de esa
versión y en [CREDITS.md](CREDITS.md). / Everyone whose pull request, report or research goes into a release is named
in its release notes and in [CREDITS.md](CREDITS.md).

## Licencia / Licence

MVK Save Editor se publica bajo la GNU GPL v3 con los términos adicionales de [NOTICE](NOTICE). Al enviar un pull
request aceptas que tu aportación se publique en los mismos términos. / MVK Save Editor is released under the GNU GPL v3
with the additional terms in [NOTICE](NOTICE). By sending a pull request you agree that your contribution is released
under the same terms.
