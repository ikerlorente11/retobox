// i18n ligero propio (sin dependencias). Diccionarios es/en + helpers puros.
// El hook reactivo `useT` vive en ./useT (este módulo NO importa el store, para
// evitar un ciclo store <-> i18n).
import type { Lang } from '../types'

export const LANG_KEY = 'retobox.lang'

export function loadLang(): Lang {
  return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'es'
}

type Dict = Record<string, string>

const es: Dict = {
  // común
  'common.add': 'Añadir',
  'common.cancel': 'Cancelar',
  'common.delete': 'Borrar',
  'common.save': 'Guardar',
  'common.create': 'Crear',
  'common.saving': 'Guardando…',
  'common.close': 'Cerrar',
  'common.again': 'Otra vez',
  'common.retry': 'Reintentar',

  // pestañas
  'tab.sorteo': 'Sorteo',
  'tab.retos': 'Retos',
  'tab.usuarios': 'Usuarios',
  'tab.combos': 'Combos',
  'tab.ajustes': 'Ajustes',

  // app
  'app.loadErrorTitle': 'No se pudo cargar',
  'app.loadError': 'Error al cargar datos.',
  'app.unexpectedDraw': 'Error inesperado al tirar.',
  'app.noConnection': 'No se pudo conectar con el servidor.',
  'app.selectUser': 'Selecciona al menos un usuario.',

  // sorteo
  'sorteo.subtitle': 'Retos al azar para tus fiestas',
  'sorteo.remaining': '/ {total} sin salir',
  'sorteo.modeRandom': 'Aleatorio total',
  'sorteo.modeSelected': 'Usuarios seleccionados',
  'sorteo.tirar': '¡Tirar!',
  'sorteo.hintNoUsers':
    'Sin usuarios: modo aleatorio simple. Añade gente en la pestaña Usuarios.',
  'sorteo.hintSelected': 'Solo entrarán los usuarios seleccionados.',
  'sorteo.hintRandom': 'Participan todos los usuarios registrados.',
  'sorteo.outTitle': 'No quedan retos',
  'sorteo.outBody':
    'Habéis agotado todas las cartas de esta sesión. Reinicia para volver a empezar.',
  'sorteo.resetSession': 'Reiniciar sesión',
  'sorteo.resetting': 'Reiniciando…',
  'sorteo.remainingSession': 'Quedan {n} retos por salir',
  'sorteo.anon': '🎭 +{n} anónimo',
  'sorteo.anonPlural': '🎭 +{n} anónimos',
  'sorteo.manageUsers': 'Gestionar usuarios',
  'reveal.elReto': 'El reto',
  'reveal.leTocaA': 'Le toca a',
  'partner.cta': 'Sortear compañero',
  'partner.heading': 'Lo hace con',
  'partner.again': 'Otro compañero',

  // retos
  'retos.title': 'Retos',
  'retos.subtitle': '{count} retos · {used} usados',
  'retos.empty': 'Aún no hay retos. ¡Crea el primero!',
  'retos.repeatable': 'Repetible',
  'retos.used': 'Usado',
  'retos.new': 'Nuevo reto',
  'retos.edit': 'Editar reto',
  'retos.delTitle': 'Borrar reto',
  'retos.delConfirmPre': '¿Seguro que quieres borrar ',
  'retos.delConfirmPost': '?',
  'retos.form.title': 'Título',
  'retos.form.titlePh': 'Ej: Imita a un famoso',
  'retos.form.description': 'Descripción',
  'retos.form.descriptionPh': 'Detalles del reto (opcional)',
  'retos.form.performers': 'Realizan el reto',
  'retos.form.involved': 'Involucrados',
  'retos.form.optional': 'Opcional',
  'retos.form.note':
    'Solo se asignan personas a quienes lo realizan; el resto de involucrados participan de forma anónima. Si lo dejas vacío solo cuentan los que lo realizan.',
  'retos.form.repeatableHint': 'Puede salir más de una vez en la misma sesión.',
  'retos.form.errTitle': 'El título es obligatorio.',
  'retos.form.errPerformers':
    'El nº de personas que realizan el reto debe ser al menos 1.',
  'retos.form.errInvolved':
    'Las personas involucradas no pueden ser menos que las que lo realizan.',
  'retos.form.errSave': 'Error al guardar.',

  // colecciones
  'col.label': 'Colección',
  'col.new': 'Nueva colección',
  'col.rename': 'Renombrar colección',
  'col.namePh': 'Ej: Fiesta, Tranqui, Picante…',
  'col.delTitle': 'Borrar colección',
  'col.delConfirmPre': '¿Seguro que quieres borrar ',
  'col.delConfirmPost': '? Se borrarán también todos sus retos.',

  // usuarios
  'users.title': 'Usuarios',
  'users.subtitle': '{count} jugadores',
  'users.empty': 'No hay usuarios. Sin ellos, el sorteo será aleatorio simple.',
  'users.new': 'Nuevo usuario',
  'users.name': 'Nombre',
  'users.namePh': 'Ej: Lucía',
  'users.color': 'Color',
  'users.errName': 'El nombre es obligatorio.',
  'users.delTitle': 'Borrar usuario',
  'users.delConfirmPre': '¿Seguro que quieres borrar a ',
  'users.delConfirmPost': '?',

  // combos
  'combos.title': 'Combos',
  'combos.subtitle': 'Crea grupos de palabras y combínalos al azar',
  'combos.group': 'Grupo',
  'combos.empty':
    'Aún no hay grupos. Crea uno (p. ej. Zona, Acción, Tiempo) con sus palabras.',
  'combos.play': '¡Jugar!',
  'combos.willRoll': 'Saldrán {n} {reels} con una combinación al azar.',
  'combos.reel': 'rodillo',
  'combos.reels': 'rodillos',
  'combos.needGroup': 'Selecciona al menos un grupo con palabras para jugar.',
  'combos.groupsCount': 'Grupos · {n}',
  'combos.activeCount': '({n} activos)',
  'combos.combination': 'Combinación',
  'combos.noWords': 'Sin palabras todavía. Edítalo para añadirlas.',
  'combos.wordsCount': '{n} palabras',
  'combos.newGroup': 'Nuevo grupo',
  'combos.editGroup': 'Editar grupo',
  'combos.groupName': 'Nombre del grupo',
  'combos.groupNamePh': 'Ej: Zona, Acción, Tiempo…',
  'combos.words': 'Palabras',
  'combos.wordsHelper': '(una por línea · {n})',
  'combos.wordsNote': 'Se ignoran líneas vacías y palabras repetidas.',
  'combos.delTitle': 'Borrar grupo',
  'combos.delConfirmPre': '¿Seguro que quieres borrar ',
  'combos.delConfirmPost': '?',

  // ajustes
  'settings.title': 'Ajustes',
  'settings.language': 'Idioma',
  'settings.languageHint': 'Elige el idioma de la app.',
  'settings.theme': 'Tema',
  'settings.themeHint': 'Elige la apariencia de la app.',
  'settings.dark': 'Oscuro',
  'settings.darkDesc': 'Neón sobre negro',
  'settings.light': 'Claro',
  'settings.lightDesc': 'Luminoso y limpio',
  'settings.reveal': 'Animación de revelado',
  'settings.revealHint': 'Elige cómo se revela el reto al tirar.',
  'settings.slot': 'Tragaperras',
  'settings.slotDesc': 'Rodillos giratorios',
  'settings.dice': 'Dado 3D',
  'settings.diceDesc': 'Cubo que rueda',
  'settings.sound': 'Sonido',
  'settings.soundHint': 'Efectos al girar y revelar.',
  'settings.stats': 'Estadísticas',
  'settings.statTotal': 'Total retos',
  'settings.statAvailable': 'Sin salir',
  'settings.statUsed': 'Salidas',
  'settings.statUsers': 'Usuarios',
  'settings.session': 'Sesión',
  'settings.sessionHint':
    'Reinicia para que todos los retos vuelvan a estar disponibles.',
  'settings.resetDone': '{n} retos reseteados.',
  'settings.resetConfirmTitle': 'Reiniciar sesión',
  'settings.resetConfirmBody':
    'Todos los retos volverán a estar disponibles. ¿Continuar?',
  'settings.retosCard': 'Retos: exportar e importar',
  'settings.retosCardHint':
    'Exporta o importa los retos de la colección activa. Al importar, los retos que ya existan en esa colección no se duplican.',
  'settings.exportRetos': 'Exportar retos',
  'settings.combosCard': 'Combos: exportar e importar',
  'settings.combosCardHint':
    'Descarga tus grupos de palabras en un fichero. Al importar, los grupos que ya existan (por nombre) no se duplican.',
  'settings.exportGroups': 'Exportar grupos',
  'settings.import': 'Importar fichero',
  'settings.importing': 'Importando…',
  'settings.exportedTo': 'Exportado a {file}.',
  'settings.importNothing': 'Nada nuevo: {n} ya existían.',
  'settings.importDone': '{imported} {noun} añadidos{extra}.',
  'settings.importDoneExtra': ' · {n} ya existían',
  'settings.importError': 'No se pudo importar.',
  'noun.retos': 'retos',
  'noun.grupos': 'grupos',

  // accesibilidad / aria-labels
  'aria.nav': 'Navegación principal',
  'common.edit': 'Editar',
  'common.rename': 'Renombrar',
  'common.select': 'Seleccionar',
  'aria.color': 'Color',

  // rodillo de relleno (señuelos) cuando no hay suficientes retos
  'reveal.decoys': 'Reto,Sorpresa,Prenda,Misión',

  // placeholder de palabras de un grupo
  'combos.wordsPh': 'Cocina\nSalón\nJardín',

  // errores de importación de fichero
  'file.invalidJson': 'El fichero no es un JSON válido.',
  'file.noRetosList': 'El fichero no contiene una lista de retos.',
  'file.noRetosValid': 'El fichero no contiene ningún reto válido.',
  'file.noGroupsList': 'El fichero no contiene una lista de grupos.',
  'file.noGroupsValid': 'El fichero no contiene ningún grupo válido.',

  // colecciones públicas / propias
  'col.public': 'Públicas',
  'col.mine': 'Mías',
  'col.readOnly': 'Colección pública: puedes jugar, pero no editarla. Para crear las tuyas',
  'col.loginToCreate': 'Inicia sesión para crear colecciones',

  // colecciones compartidas
  'col.shared': 'Compartidas conmigo',
  'col.by': 'de {name}',
  'col.viewerReadOnly': 'Compartida por {name}: puedes jugarla, pero no editarla.',
  'col.editorHint': 'Compartida por {name}: puedes añadir, cambiar y borrar sus retos.',
  'col.copy': 'Hacer una copia',
  'col.copying': 'Copiando…',
  'col.leave': 'Quitar de mi lista',
  'col.leaveConfirm':
    '«{name}» dejará de aparecer en tu lista. Para volver a verla necesitarás el enlace o que te la vuelvan a compartir.',
  'share.button': 'Compartir',
  'share.title': 'Compartir colección',
  'share.linkTitle': 'Enlace',
  'share.linkHint':
    'Quien tenga el enlace podrá jugar esta colección, tenga cuenta o no, pero no editarla. Verá tus cambios al momento.',
  'share.linkCreate': 'Crear enlace',
  'share.copy': 'Copiar',
  'share.copied': '¡Copiado!',
  'share.send': 'Enviar…',
  'share.sendText': 'Juega a «{name}» en RetoBox',
  'share.renew': 'Renovar',
  'share.disable': 'Desactivar',
  'share.renewConfirm':
    'El enlace actual dejará de funcionar y quien entró con él perderá el acceso. ¿Crear uno nuevo?',
  'share.disableConfirm':
    'El enlace dejará de funcionar y quien entró con él perderá el acceso. ¿Desactivarlo?',
  'share.guests': 'Personas sin cuenta que han entrado con el enlace: {count}',
  'share.peopleTitle': 'Personas con cuenta',
  'share.peopleHint':
    'Comparte con alguien que ya tenga cuenta en RetoBox: le aparecerá en «Compartidas conmigo».',
  'share.emailPh': 'Email de su cuenta',
  'share.roleViewer': 'Solo jugar',
  'share.roleEditor': 'Puede editar',
  'share.invite': 'Invitar',
  'share.viaLink': 'entró con el enlace',
  'share.noPeople': 'Todavía no la has compartido con nadie.',
  'share.remove': 'Quitar acceso a',
  'link.joinedTitle': '¡Te han compartido una colección!',
  'link.joined': '«{name}», de {owner}, ya está en tus colecciones y es la activa.',
  'link.joinedGuest': 'Se guarda en este navegador. Si inicias sesión, pasará a tu cuenta.',
  'link.play': 'Jugar',
  'link.seeRetos': 'Ver retos',
  'link.errorTitle': 'No se pudo abrir el enlace',
  'link.error': 'No se pudo abrir el enlace.',
  'combos.presetGroup': 'Grupo público',

  // cuenta
  'auth.account': 'Cuenta',
  'auth.login': 'Iniciar sesión',
  'auth.register': 'Registrarse',
  'auth.logout': 'Cerrar sesión',
  'auth.loginOrRegister': 'Iniciar sesión o registrarse',
  'auth.loginTitle': 'Iniciar sesión',
  'auth.registerTitle': 'Crear cuenta',
  'auth.why': 'Con una cuenta puedes crear tus propias colecciones de retos y guardarlas.',
  'auth.guestHint':
    'Estás como invitado: puedes jugar con las colecciones públicas. Regístrate para crear y guardar las tuyas.',
  'auth.namePh': 'Nombre (opcional)',
  'auth.emailPh': 'Email',
  'auth.passwordPh': 'Contraseña',
  'auth.passwordHint': 'Mínimo 8 caracteres.',
  'auth.or': 'o',
  'auth.errRequired': 'Email y contraseña son obligatorios.',
  'auth.errPassword': 'La contraseña debe tener al menos 8 caracteres.',
  'auth.errGeneric': 'No se pudo iniciar sesión.',
  'auth.googleUnavailable': 'No se pudo cargar el acceso con Google.',
  'settings.importNeedsLogin': 'Inicia sesión para importar retos a tus colecciones.',
  'settings.importPreset': 'La colección activa es pública. Elige una tuya para importar.',
  'settings.importViewer':
    'La colección activa está compartida contigo solo para jugar. Elige una tuya para importar.',

  // errores devueltos por el backend (traducidos en el cliente)
  'err.validation': 'Datos no válidos.',
  'err.noChallenges': 'No quedan retos disponibles. Reinicia la sesión.',
  'err.challengeNotFound': 'Reto no encontrado.',
  'err.userNotFound': 'Usuario no encontrado.',
  'err.collectionNotFound': 'Colección no encontrada.',
  'err.loginRequired': 'Inicia sesión para hacer esto.',
  'err.presetReadOnly': 'Las colecciones públicas no se pueden modificar.',
  'err.badCredentials': 'Email o contraseña incorrectos.',
  'err.emailTaken': 'Ya existe una cuenta con ese email.',
  'err.tooManyAttempts': 'Demasiados intentos. Espera unos minutos.',
  'err.invalidEmail': 'Email no válido.',
  'err.googleToken': 'Token de Google no válido.',
  'err.googleDisabled': 'Google login no está configurado.',
  'err.groupNotFound': 'Grupo no encontrado.',
  'err.involvedBelowRequired':
    'Las personas involucradas no pueden ser menos que las que realizan el reto.',
  'err.linkNotFound': 'Este enlace no existe o se ha desactivado.',
  'err.noAccount': 'No hay ninguna cuenta con ese email.',
  'err.selfShare': 'Esa cuenta es la tuya.',
  'err.ownerOnly': 'Solo el dueño de la colección puede hacer esto.',
  'err.viewerReadOnly': 'Solo puedes jugar con esta colección, no editarla.',
  'err.memberNotFound': 'Esa persona no tiene acceso a la colección.',
  'err.notAMember': 'Esta colección no está compartida contigo.',
}

const en: Dict = {
  'common.add': 'Add',
  'common.cancel': 'Cancel',
  'common.delete': 'Delete',
  'common.save': 'Save',
  'common.create': 'Create',
  'common.saving': 'Saving…',
  'common.close': 'Close',
  'common.again': 'Again',
  'common.retry': 'Retry',

  'tab.sorteo': 'Draw',
  'tab.retos': 'Challenges',
  'tab.usuarios': 'Users',
  'tab.combos': 'Combos',
  'tab.ajustes': 'Settings',

  'app.loadErrorTitle': "Couldn't load",
  'app.loadError': 'Error loading data.',
  'app.unexpectedDraw': 'Unexpected error drawing.',
  'app.noConnection': "Couldn't connect to the server.",
  'app.selectUser': 'Select at least one user.',

  'sorteo.subtitle': 'Random challenges for your parties',
  'sorteo.remaining': '/ {total} not yet drawn',
  'sorteo.modeRandom': 'Fully random',
  'sorteo.modeSelected': 'Selected users',
  'sorteo.tirar': 'Draw!',
  'sorteo.hintNoUsers':
    'No users: simple random mode. Add people in the Users tab.',
  'sorteo.hintSelected': 'Only the selected users will take part.',
  'sorteo.hintRandom': 'All registered users take part.',
  'sorteo.outTitle': 'No challenges left',
  'sorteo.outBody':
    "You've used all the cards this session. Reset to start over.",
  'sorteo.resetSession': 'Reset session',
  'sorteo.resetting': 'Resetting…',
  'sorteo.remainingSession': '{n} challenges left to draw',
  'sorteo.anon': '🎭 +{n} anonymous',
  'sorteo.anonPlural': '🎭 +{n} anonymous',
  'sorteo.manageUsers': 'Manage users',
  'reveal.elReto': 'The challenge',
  'reveal.leTocaA': "It's for",
  'partner.cta': 'Draw a partner',
  'partner.heading': 'Does it with',
  'partner.again': 'Another partner',

  'retos.title': 'Challenges',
  'retos.subtitle': '{count} challenges · {used} used',
  'retos.empty': 'No challenges yet. Create the first one!',
  'retos.repeatable': 'Repeatable',
  'retos.used': 'Used',
  'retos.new': 'New challenge',
  'retos.edit': 'Edit challenge',
  'retos.delTitle': 'Delete challenge',
  'retos.delConfirmPre': 'Are you sure you want to delete ',
  'retos.delConfirmPost': '?',
  'retos.form.title': 'Title',
  'retos.form.titlePh': 'E.g. Impersonate a celebrity',
  'retos.form.description': 'Description',
  'retos.form.descriptionPh': 'Challenge details (optional)',
  'retos.form.performers': 'Perform the challenge',
  'retos.form.involved': 'Involved',
  'retos.form.optional': 'Optional',
  'retos.form.note':
    'Only performers get assigned a name; the other involved people take part anonymously. If left empty, only performers count.',
  'retos.form.repeatableHint': 'Can come up more than once in the same session.',
  'retos.form.errTitle': 'Title is required.',
  'retos.form.errPerformers': 'The number of performers must be at least 1.',
  'retos.form.errInvolved':
    'Involved people cannot be fewer than the performers.',
  'retos.form.errSave': "Couldn't save.",

  'col.label': 'Collection',
  'col.new': 'New collection',
  'col.rename': 'Rename collection',
  'col.namePh': 'E.g. Party, Chill, Spicy…',
  'col.delTitle': 'Delete collection',
  'col.delConfirmPre': 'Are you sure you want to delete ',
  'col.delConfirmPost': '? All its challenges will be deleted too.',

  'users.title': 'Users',
  'users.subtitle': '{count} players',
  'users.empty': 'No users. Without them, the draw is simple random.',
  'users.new': 'New user',
  'users.name': 'Name',
  'users.namePh': 'E.g. Lucía',
  'users.color': 'Color',
  'users.errName': 'Name is required.',
  'users.delTitle': 'Delete user',
  'users.delConfirmPre': 'Are you sure you want to delete ',
  'users.delConfirmPost': '?',

  'combos.title': 'Combos',
  'combos.subtitle': 'Create word groups and combine them at random',
  'combos.group': 'Group',
  'combos.empty':
    'No groups yet. Create one (e.g. Zone, Action, Time) with its words.',
  'combos.play': 'Play!',
  'combos.willRoll': '{n} {reels} will appear with a random combination.',
  'combos.reel': 'reel',
  'combos.reels': 'reels',
  'combos.needGroup': 'Select at least one group with words to play.',
  'combos.groupsCount': 'Groups · {n}',
  'combos.activeCount': '({n} active)',
  'combos.combination': 'Combination',
  'combos.noWords': 'No words yet. Edit it to add some.',
  'combos.wordsCount': '{n} words',
  'combos.newGroup': 'New group',
  'combos.editGroup': 'Edit group',
  'combos.groupName': 'Group name',
  'combos.groupNamePh': 'E.g. Zone, Action, Time…',
  'combos.words': 'Words',
  'combos.wordsHelper': '(one per line · {n})',
  'combos.wordsNote': 'Empty lines and repeated words are ignored.',
  'combos.delTitle': 'Delete group',
  'combos.delConfirmPre': 'Are you sure you want to delete ',
  'combos.delConfirmPost': '?',

  'settings.title': 'Settings',
  'settings.language': 'Language',
  'settings.languageHint': 'Choose the app language.',
  'settings.theme': 'Theme',
  'settings.themeHint': 'Choose the app appearance.',
  'settings.dark': 'Dark',
  'settings.darkDesc': 'Neon on black',
  'settings.light': 'Light',
  'settings.lightDesc': 'Bright and clean',
  'settings.reveal': 'Reveal animation',
  'settings.revealHint': 'Choose how the challenge is revealed.',
  'settings.slot': 'Slot machine',
  'settings.slotDesc': 'Spinning reels',
  'settings.dice': '3D dice',
  'settings.diceDesc': 'A rolling cube',
  'settings.sound': 'Sound',
  'settings.soundHint': 'Effects when spinning and revealing.',
  'settings.stats': 'Stats',
  'settings.statTotal': 'Total challenges',
  'settings.statAvailable': 'Not drawn',
  'settings.statUsed': 'Drawn',
  'settings.statUsers': 'Users',
  'settings.session': 'Session',
  'settings.sessionHint': 'Reset so all challenges are available again.',
  'settings.resetDone': '{n} challenges reset.',
  'settings.resetConfirmTitle': 'Reset session',
  'settings.resetConfirmBody': 'All challenges will be available again. Continue?',
  'settings.retosCard': 'Challenges: export & import',
  'settings.retosCardHint':
    "Export or import the active collection's challenges. On import, challenges already in that collection are not duplicated.",
  'settings.exportRetos': 'Export challenges',
  'settings.combosCard': 'Combos: export & import',
  'settings.combosCardHint':
    "Download your word groups to a file. On import, groups that already exist (by name) are not duplicated.",
  'settings.exportGroups': 'Export groups',
  'settings.import': 'Import file',
  'settings.importing': 'Importing…',
  'settings.exportedTo': 'Exported to {file}.',
  'settings.importNothing': 'Nothing new: {n} already existed.',
  'settings.importDone': '{imported} {noun} added{extra}.',
  'settings.importDoneExtra': ' · {n} already existed',
  'settings.importError': "Couldn't import.",
  'noun.retos': 'challenges',
  'noun.grupos': 'groups',

  'aria.nav': 'Main navigation',
  'common.edit': 'Edit',
  'common.rename': 'Rename',
  'common.select': 'Select',
  'aria.color': 'Color',

  'reveal.decoys': 'Challenge,Surprise,Dare,Mission',

  'combos.wordsPh': 'Kitchen\nLiving room\nGarden',

  'file.invalidJson': 'The file is not valid JSON.',
  'file.noRetosList': 'The file does not contain a list of challenges.',
  'file.noRetosValid': 'The file contains no valid challenges.',
  'file.noGroupsList': 'The file does not contain a list of groups.',
  'file.noGroupsValid': 'The file contains no valid groups.',

  // public / own collections
  'col.public': 'Public',
  'col.mine': 'Mine',
  'col.readOnly': "Public collection: you can play it, but not edit it. To create your own,",
  'col.loginToCreate': 'Sign in to create collections',

  // shared collections
  'col.shared': 'Shared with me',
  'col.by': 'by {name}',
  'col.viewerReadOnly': 'Shared by {name}: you can play it, but not edit it.',
  'col.editorHint': 'Shared by {name}: you can add, change and delete its challenges.',
  'col.copy': 'Make a copy',
  'col.copying': 'Copying…',
  'col.leave': 'Remove from my list',
  'col.leaveConfirm':
    "“{name}” will no longer appear in your list. To see it again you'll need the link or to have it shared with you again.",
  'share.button': 'Share',
  'share.title': 'Share collection',
  'share.linkTitle': 'Link',
  'share.linkHint':
    "Anyone with the link can play this collection, with or without an account, but can't edit it. They see your changes right away.",
  'share.linkCreate': 'Create link',
  'share.copy': 'Copy',
  'share.copied': 'Copied!',
  'share.send': 'Send…',
  'share.sendText': 'Play “{name}” on RetoBox',
  'share.renew': 'Renew',
  'share.disable': 'Turn off',
  'share.renewConfirm':
    'The current link will stop working and whoever joined with it will lose access. Create a new one?',
  'share.disableConfirm':
    'The link will stop working and whoever joined with it will lose access. Turn it off?',
  'share.guests': 'People without an account who joined with the link: {count}',
  'share.peopleTitle': 'People with an account',
  'share.peopleHint':
    'Share with someone who already has a RetoBox account: it will show up under “Shared with me”.',
  'share.emailPh': 'Their account email',
  'share.roleViewer': 'Play only',
  'share.roleEditor': 'Can edit',
  'share.invite': 'Invite',
  'share.viaLink': 'joined with the link',
  'share.noPeople': "You haven't shared it with anyone yet.",
  'share.remove': 'Remove access for',
  'link.joinedTitle': 'A collection was shared with you!',
  'link.joined': '“{name}”, by {owner}, is now in your collections and is the active one.',
  'link.joinedGuest': "It's saved in this browser. If you sign in, it moves to your account.",
  'link.play': 'Play',
  'link.seeRetos': 'See challenges',
  'link.errorTitle': "Couldn't open the link",
  'link.error': "Couldn't open the link.",
  'combos.presetGroup': 'Public group',

  // account
  'auth.account': 'Account',
  'auth.login': 'Sign in',
  'auth.register': 'Sign up',
  'auth.logout': 'Sign out',
  'auth.loginOrRegister': 'Sign in or sign up',
  'auth.loginTitle': 'Sign in',
  'auth.registerTitle': 'Create account',
  'auth.why': 'With an account you can create your own challenge collections and keep them.',
  'auth.guestHint':
    'You are a guest: you can play the public collections. Sign up to create and keep your own.',
  'auth.namePh': 'Name (optional)',
  'auth.emailPh': 'Email',
  'auth.passwordPh': 'Password',
  'auth.passwordHint': 'At least 8 characters.',
  'auth.or': 'or',
  'auth.errRequired': 'Email and password are required.',
  'auth.errPassword': 'Password must be at least 8 characters.',
  'auth.errGeneric': 'Could not sign in.',
  'auth.googleUnavailable': 'Could not load Google sign-in.',
  'settings.importNeedsLogin': 'Sign in to import challenges into your collections.',
  'settings.importPreset': 'The active collection is public. Pick one of yours to import.',
  'settings.importViewer':
    'The active collection is shared with you to play only. Pick one of yours to import.',

  'err.validation': 'Invalid data.',
  'err.noChallenges': 'No challenges left. Reset the session.',
  'err.challengeNotFound': 'Challenge not found.',
  'err.userNotFound': 'User not found.',
  'err.collectionNotFound': 'Collection not found.',
  'err.loginRequired': 'Sign in to do this.',
  'err.presetReadOnly': 'Public collections cannot be modified.',
  'err.badCredentials': 'Wrong email or password.',
  'err.emailTaken': 'An account with that email already exists.',
  'err.tooManyAttempts': 'Too many attempts. Wait a few minutes.',
  'err.invalidEmail': 'Invalid email.',
  'err.googleToken': 'Invalid Google token.',
  'err.googleDisabled': 'Google sign-in is not configured.',
  'err.groupNotFound': 'Group not found.',
  'err.involvedBelowRequired':
    'Involved people cannot be fewer than the performers.',
  'err.linkNotFound': "This link doesn't exist or has been turned off.",
  'err.noAccount': 'There is no account with that email.',
  'err.selfShare': "That's your own account.",
  'err.ownerOnly': 'Only the owner of the collection can do this.',
  'err.viewerReadOnly': 'You can only play this collection, not edit it.',
  'err.memberNotFound': "That person doesn't have access to the collection.",
  'err.notAMember': "This collection isn't shared with you.",
}

const dicts: Record<Lang, Dict> = { es, en }

// Mapea los mensajes (en español) que devuelve el backend a claves i18n, para
// poder mostrarlos en el idioma activo. Si no se reconoce, se deja tal cual.
const apiErrorMap: Record<string, string> = {
  'Selecciona al menos un usuario.': 'app.selectUser',
  'No quedan retos disponibles. Reinicia la sesión.': 'err.noChallenges',
  'Reto no encontrado.': 'err.challengeNotFound',
  'Usuario no encontrado.': 'err.userNotFound',
  'Colección no encontrada.': 'err.collectionNotFound',
  'Inicia sesión para hacer esto.': 'err.loginRequired',
  'Las colecciones públicas no se pueden modificar.': 'err.presetReadOnly',
  'Email o contraseña incorrectos.': 'err.badCredentials',
  'Ya existe una cuenta con ese email.': 'err.emailTaken',
  'Demasiados intentos. Espera unos minutos.': 'err.tooManyAttempts',
  'Email no válido.': 'err.invalidEmail',
  'Token de Google no válido.': 'err.googleToken',
  'Google login no está configurado.': 'err.googleDisabled',
  'Grupo no encontrado.': 'err.groupNotFound',
  'Las personas involucradas no pueden ser menos que las que realizan el reto.':
    'err.involvedBelowRequired',
  'Este enlace no existe o se ha desactivado.': 'err.linkNotFound',
  'No hay ninguna cuenta con ese email.': 'err.noAccount',
  'Esa cuenta es la tuya.': 'err.selfShare',
  'Solo el dueño de la colección puede hacer esto.': 'err.ownerOnly',
  'Solo puedes jugar con esta colección, no editarla.': 'err.viewerReadOnly',
  'Esa persona no tiene acceso a la colección.': 'err.memberNotFound',
  'Esta colección no está compartida contigo.': 'err.notAMember',
}

export function translateApiError(detail: string, lang?: Lang): string {
  const key = apiErrorMap[detail]
  return key ? translate(lang ?? loadLang(), key) : detail
}

export function translate(
  lang: Lang,
  key: string,
  params?: Record<string, string | number>,
): string {
  let s = dicts[lang][key] ?? es[key] ?? key
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      s = s.replace(`{${k}}`, String(v))
    }
  }
  return s
}

export type TFunc = (
  key: string,
  params?: Record<string, string | number>,
) => string
