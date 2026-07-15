// Curated translations for the most visible UI strings.
// Any key missing here falls back to the English base (see en.ts).
// This keeps bundle size small while still delivering a real multi-language experience.

import type { Dict } from './en';

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

export const es: DeepPartial<Dict> = {
  common: { ok: 'OK', cancel: 'Cancelar', save: 'Guardar', delete: 'Eliminar', edit: 'Editar', back: 'Atrás', next: 'Siguiente', continue: 'Continuar', submit: 'Enviar', close: 'Cerrar', loading: 'Cargando…', search: 'Buscar', all: 'Todo', free: 'GRATIS', verified: 'Verificado', verify: 'Verificar', required: 'Por favor rellena todos los campos' },
  brand: { name: 'Luvio', tagline: 'Encuentra ayuda cerca o gana con trabajos locales', join: 'Únete a Luvio' },
  auth: {
    welcomeBack: 'Bienvenido de nuevo', login: 'Iniciar sesión', signup: 'Registrarse', createAccount: 'Crear cuenta',
    emailOrPhone: 'Correo o teléfono', email: 'Correo', phone: 'Número de teléfono', password: 'Contraseña',
    passwordHint: 'Mín. 6 caracteres', fullName: 'Nombre completo', forgotPassword: '¿Olvidaste tu contraseña?',
    noAccount: '¿No tienes cuenta? ', or: 'o', continueWithGoogle: 'Continuar con Google',
    verifyPhoneTitle: 'Verifica tu teléfono', verificationCode: 'Código de verificación',
    sendCode: 'Enviar código', verifyCreate: 'Verificar y crear cuenta', resend: '¿No recibiste el código? Reenviar',
    useAsTitle: 'Quiero usar Luvio como',
    role_both: 'Todo en uno', role_both_sub: 'Publicar, trabajar y vender',
    role_customer: 'Cliente', role_customer_sub: 'Necesito ayuda con trabajos',
    role_worker: 'Trabajador', role_worker_sub: 'Quiero ganar con trabajos locales',
    role_seller: 'Vendedor', role_seller_sub: 'Quiero vender o regalar artículos',
    forgotTitle: '¿Olvidaste tu contraseña?', sendResetCode: 'Enviar código', newPassword: 'Nueva contraseña',
    resetPassword: 'Restablecer contraseña', backToLogin: 'Volver a iniciar sesión',
  },
  tabs: { jobs: 'Trabajos', market: 'Mercado', post: 'Publicar', chats: 'Chats', profile: 'Perfil' },
  home: { setYourCity: 'Elige tu ciudad', searchPlaceholder: 'Buscar trabajos…', noJobs: 'Aún no hay trabajos cerca', postAJob: 'Publicar trabajo' },
  market: { title: 'Mercado local', subtitle: 'Compra, vende o regala cerca', forSale: 'En venta', freeStuff: 'Gratis', empty: 'Nada publicado aún', postAnItem: 'Publicar artículo' },
  post: {
    chooserTitle: '¿Qué quieres publicar?', chooserSub: 'Pide ayuda a tu vecindario u ofrece algo a la comunidad.',
    postJob: 'Publicar trabajo', postItem: 'Vender o regalar artículo',
    tip: 'Publicar es gratis. Puedes chatear y elegir con quién trabajar.',
    jobTitle: 'Publicar trabajo', itemTitle: 'Publicar artículo',
    submitJob: 'Publicar trabajo', postForSale: 'Publicar en venta', postAsFree: 'Publicar gratis',
    description: 'Descripción', photos: 'Fotos',
  },
  job: { details: 'Detalles del trabajo', offers: 'Ofertas ({n})', noOffers: 'Sin ofertas aún', sendOffer: 'Enviar oferta', updateOffer: 'Actualizar oferta', chat: 'Chat', hire: 'Contratar', hired: 'CONTRATADO', markComplete: 'Marcar como completado', leaveReview: 'Dejar una reseña', reviewCustomer: 'Reseñar cliente', hiredChatCustomer: 'Chat con cliente', waitingForOffers: 'Esperando ofertas...', jobIs: 'Este trabajo está {status}.' },
  listing: { item: 'Artículo', markSold: 'Marcar vendido', contactSeller: 'Chat con vendedor', unavailable: 'Este artículo ya no está disponible.' },
  myJobs: { title: 'Mis trabajos', posted: 'Publicados', bidded: 'Ofertas', history: 'Historial', emptyPosted: 'Sin trabajos activos', emptyBidded: 'Sin ofertas activas', emptyHistory: 'Sin trabajos completados', emptyPostedSub: 'Publica tu primer trabajo.', emptyBiddedSub: 'Explora y envía tu primera oferta.', emptyHistorySub: 'Aquí aparecerán los completados.' },
  profile: { activity: 'Actividad', myJobs: 'Mis trabajos', myListings: 'Mis anuncios', notifications: 'Notificaciones', logout: 'Cerrar sesión', language: 'Idioma', settings: 'Ajustes', reviews: 'Reseñas', skills: 'Habilidades' },
  chats: { title: 'Chats', empty: 'Aún no hay conversaciones', typeMessage: 'Escribe un mensaje', sayHi: 'Saluda para iniciar la conversación', viewJob: 'Ver trabajo' },
  language: { title: 'Idioma', chooseSub: 'Elige tu idioma preferido' },
};

export const fr: DeepPartial<Dict> = {
  common: { ok: 'OK', cancel: 'Annuler', save: 'Enregistrer', delete: 'Supprimer', edit: 'Modifier', back: 'Retour', next: 'Suivant', continue: 'Continuer', submit: 'Envoyer', close: 'Fermer', loading: 'Chargement…', search: 'Rechercher', all: 'Tous', free: 'GRATUIT', verified: 'Vérifié', verify: 'Vérifier', required: 'Merci de remplir tous les champs' },
  brand: { name: 'Luvio', tagline: 'Trouvez de l\u2019aide près de chez vous', join: 'Rejoindre Luvio' },
  auth: {
    welcomeBack: 'Bon retour', login: 'Se connecter', signup: 'S\u2019inscrire', createAccount: 'Créer un compte',
    emailOrPhone: 'E-mail ou téléphone', email: 'E-mail', phone: 'Numéro de téléphone', password: 'Mot de passe',
    passwordHint: 'Min. 6 caractères', fullName: 'Nom complet', forgotPassword: 'Mot de passe oublié\u00A0?',
    noAccount: 'Pas de compte\u00A0? ', or: 'ou', continueWithGoogle: 'Continuer avec Google',
    verifyPhoneTitle: 'Vérifier votre téléphone', verificationCode: 'Code de vérification',
    sendCode: 'Envoyer le code', verifyCreate: 'Vérifier et créer', resend: 'Renvoyer le code',
    useAsTitle: 'Je veux utiliser Luvio comme',
    role_both: 'Tout en un', role_both_sub: 'Publier, travailler, vendre',
    role_customer: 'Client', role_customer_sub: 'J\u2019ai besoin d\u2019aide',
    role_worker: 'Travailleur', role_worker_sub: 'Je veux gagner près de chez moi',
    role_seller: 'Vendeur', role_seller_sub: 'Je veux vendre ou donner des objets',
    forgotTitle: 'Mot de passe oublié\u00A0?', sendResetCode: 'Envoyer le code', newPassword: 'Nouveau mot de passe',
    resetPassword: 'Réinitialiser', backToLogin: 'Retour à la connexion',
  },
  tabs: { jobs: 'Emplois', market: 'Marché', post: 'Publier', chats: 'Chats', profile: 'Profil' },
  home: { setYourCity: 'Choisir votre ville', searchPlaceholder: 'Rechercher…', noJobs: 'Aucun emploi à proximité', postAJob: 'Publier un job' },
  market: { title: 'Marché communautaire', subtitle: 'Acheter, vendre ou donner près de chez vous', forSale: 'À vendre', freeStuff: 'Gratuit', empty: 'Rien publié encore', postAnItem: 'Publier un article' },
  post: { chooserTitle: 'Que voulez-vous publier\u00A0?', postJob: 'Publier un job', postItem: 'Vendre ou donner un article', tip: 'Publier est gratuit.', submitJob: 'Publier', postForSale: 'Publier à vendre', postAsFree: 'Publier gratuit', description: 'Description', photos: 'Photos' },
  job: { details: 'Détails du job', offers: 'Offres ({n})', noOffers: 'Aucune offre pour l\u2019instant', sendOffer: 'Envoyer une offre', updateOffer: 'Mettre à jour l\u2019offre', chat: 'Chat', hire: 'Embaucher', hired: 'EMBAUCHÉ', markComplete: 'Marquer terminé', leaveReview: 'Laisser un avis', reviewCustomer: 'Évaluer le client', hiredChatCustomer: 'Chat avec le client', waitingForOffers: 'En attente d\u2019offres...', jobIs: 'Ce job est {status}.' },
  listing: { item: 'Article', markSold: 'Marquer vendu', contactSeller: 'Contacter le vendeur', unavailable: 'Cet article n\u2019est plus disponible.' },
  myJobs: { title: 'Mes jobs', posted: 'Publiés', bidded: 'Offres', history: 'Historique', emptyPosted: 'Aucun job actif', emptyBidded: 'Aucune offre active', emptyHistory: 'Aucun job terminé', emptyPostedSub: 'Publiez votre premier job.', emptyBiddedSub: 'Parcourez et envoyez votre première offre.', emptyHistorySub: 'Les jobs terminés apparaîtront ici.' },
  profile: { activity: 'Activité', myJobs: 'Mes jobs', myListings: 'Mes annonces', notifications: 'Notifications', logout: 'Se déconnecter', language: 'Langue', settings: 'Paramètres', reviews: 'Avis', skills: 'Compétences' },
  chats: { title: 'Chats', empty: 'Aucune conversation', typeMessage: 'Écrire un message', sayHi: 'Dites bonjour pour démarrer', viewJob: 'Voir le job' },
  language: { title: 'Langue', chooseSub: 'Choisissez votre langue' },
};

export const de: DeepPartial<Dict> = {
  common: { ok: 'OK', cancel: 'Abbrechen', save: 'Speichern', delete: 'Löschen', edit: 'Bearbeiten', back: 'Zurück', next: 'Weiter', continue: 'Weiter', submit: 'Absenden', close: 'Schließen', loading: 'Laden…', search: 'Suchen', all: 'Alle', free: 'GRATIS', verified: 'Verifiziert', verify: 'Verifizieren', required: 'Bitte alle Pflichtfelder ausfüllen' },
  brand: { name: 'Luvio', tagline: 'Hilfe in der Nähe finden oder verdienen', join: 'Luvio beitreten' },
  auth: {
    welcomeBack: 'Willkommen zurück', login: 'Anmelden', signup: 'Registrieren', createAccount: 'Konto erstellen',
    emailOrPhone: 'E-Mail oder Telefon', email: 'E-Mail', phone: 'Telefonnummer', password: 'Passwort',
    passwordHint: 'Min. 6 Zeichen', fullName: 'Vollständiger Name', forgotPassword: 'Passwort vergessen?',
    noAccount: 'Kein Konto? ', or: 'oder', continueWithGoogle: 'Weiter mit Google',
    verifyPhoneTitle: 'Telefonnummer verifizieren', verificationCode: 'Bestätigungscode',
    sendCode: 'Code senden', verifyCreate: 'Verifizieren und erstellen', resend: 'Code erneut senden',
    useAsTitle: 'Ich möchte Luvio nutzen als',
    role_both: 'Alles-in-einem', role_both_sub: 'Aufträge, Arbeit und Verkauf',
    role_customer: 'Kunde', role_worker: 'Arbeiter', role_seller: 'Verkäufer',
    forgotTitle: 'Passwort vergessen?', sendResetCode: 'Code senden', newPassword: 'Neues Passwort',
    resetPassword: 'Passwort zurücksetzen', backToLogin: 'Zurück zur Anmeldung',
  },
  tabs: { jobs: 'Jobs', market: 'Markt', post: 'Posten', chats: 'Chats', profile: 'Profil' },
  home: { setYourCity: 'Stadt wählen', searchPlaceholder: 'Jobs suchen…', noJobs: 'Noch keine Jobs in der Nähe', postAJob: 'Job posten' },
  market: { title: 'Community-Markt', subtitle: 'Kaufen, verkaufen oder verschenken', forSale: 'Zu verkaufen', freeStuff: 'Kostenlos', empty: 'Noch nichts eingestellt', postAnItem: 'Artikel einstellen' },
  post: { chooserTitle: 'Was möchtest du posten?', postJob: 'Job posten', postItem: 'Artikel verkaufen/verschenken', tip: 'Posten ist kostenlos.', submitJob: 'Job posten', postForSale: 'Zum Verkauf posten', postAsFree: 'Gratis posten', description: 'Beschreibung', photos: 'Fotos' },
  job: { details: 'Job-Details', offers: 'Angebote ({n})', noOffers: 'Noch keine Angebote', sendOffer: 'Angebot senden', updateOffer: 'Angebot aktualisieren', chat: 'Chat', hire: 'Anstellen', hired: 'ANGESTELLT', markComplete: 'Als erledigt markieren', leaveReview: 'Bewertung abgeben', reviewCustomer: 'Kunden bewerten', hiredChatCustomer: 'Chat mit Kunde', waitingForOffers: 'Warte auf Angebote...', jobIs: 'Dieser Job ist {status}.' },
  listing: { item: 'Artikel', markSold: 'Als verkauft', contactSeller: 'Verkäufer kontaktieren', unavailable: 'Dieser Artikel ist nicht mehr verfügbar.' },
  myJobs: { title: 'Meine Jobs', posted: 'Gepostet', bidded: 'Geboten', history: 'Verlauf', emptyPosted: 'Keine aktiven Jobs', emptyBidded: 'Keine aktiven Angebote', emptyHistory: 'Noch keine abgeschlossenen Jobs', emptyPostedSub: 'Poste deinen ersten Job.', emptyBiddedSub: 'Stöbere und sende dein erstes Angebot.', emptyHistorySub: 'Abgeschlossene Jobs erscheinen hier.' },
  profile: { activity: 'Aktivität', myJobs: 'Meine Jobs', myListings: 'Meine Anzeigen', notifications: 'Benachrichtigungen', logout: 'Abmelden', language: 'Sprache', settings: 'Einstellungen', reviews: 'Bewertungen', skills: 'Fähigkeiten' },
  chats: { title: 'Chats', empty: 'Noch keine Unterhaltungen', typeMessage: 'Nachricht schreiben', sayHi: 'Sag Hallo, um zu starten', viewJob: 'Job ansehen' },
  language: { title: 'Sprache', chooseSub: 'Wähle deine Sprache' },
};

export const pt: DeepPartial<Dict> = {
  common: { ok: 'OK', cancel: 'Cancelar', save: 'Salvar', delete: 'Excluir', edit: 'Editar', back: 'Voltar', next: 'Próximo', continue: 'Continuar', submit: 'Enviar', close: 'Fechar', loading: 'Carregando…', search: 'Pesquisar', all: 'Todos', free: 'GRÁTIS', verified: 'Verificado', verify: 'Verificar', required: 'Preencha todos os campos' },
  brand: { name: 'Luvio', tagline: 'Encontre ajuda perto ou ganhe com trabalhos locais', join: 'Entrar no Luvio' },
  auth: { welcomeBack: 'Bem-vindo de volta', login: 'Entrar', signup: 'Cadastrar', createAccount: 'Criar conta', emailOrPhone: 'E-mail ou telefone', email: 'E-mail', phone: 'Telefone', password: 'Senha', fullName: 'Nome completo', forgotPassword: 'Esqueceu a senha?', or: 'ou', continueWithGoogle: 'Continuar com Google', verifyPhoneTitle: 'Verifique seu telefone', sendCode: 'Enviar código', verifyCreate: 'Verificar e criar', useAsTitle: 'Quero usar o Luvio como', role_both: 'Tudo em um', role_customer: 'Cliente', role_worker: 'Trabalhador', role_seller: 'Vendedor', backToLogin: 'Voltar para login' },
  tabs: { jobs: 'Trabalhos', market: 'Mercado', post: 'Publicar', chats: 'Chats', profile: 'Perfil' },
  home: { setYourCity: 'Escolha sua cidade', noJobs: 'Nenhum trabalho por perto', postAJob: 'Publicar trabalho' },
  market: { title: 'Mercado local', subtitle: 'Compre, venda ou doe perto de você', forSale: 'À venda', freeStuff: 'Grátis', empty: 'Nada publicado', postAnItem: 'Publicar item' },
  post: { chooserTitle: 'O que você quer publicar?', postJob: 'Publicar trabalho', postItem: 'Vender ou doar item' },
  profile: { activity: 'Atividade', myJobs: 'Meus trabalhos', myListings: 'Meus anúncios', notifications: 'Notificações', logout: 'Sair', language: 'Idioma', settings: 'Configurações' },
  chats: { title: 'Chats', empty: 'Sem conversas ainda', typeMessage: 'Escreva uma mensagem' },
  language: { title: 'Idioma', chooseSub: 'Escolha seu idioma' },
};

export const it: DeepPartial<Dict> = {
  common: { ok: 'OK', cancel: 'Annulla', save: 'Salva', delete: 'Elimina', edit: 'Modifica', back: 'Indietro', next: 'Avanti', continue: 'Continua', submit: 'Invia', close: 'Chiudi', loading: 'Caricamento…', search: 'Cerca', all: 'Tutti', free: 'GRATIS', verified: 'Verificato', verify: 'Verifica', required: 'Compila tutti i campi' },
  brand: { name: 'Luvio', tagline: 'Trova aiuto vicino o guadagna con lavori locali', join: 'Unisciti a Luvio' },
  auth: { welcomeBack: 'Bentornato', login: 'Accedi', signup: 'Registrati', createAccount: 'Crea account', emailOrPhone: 'Email o telefono', password: 'Password', fullName: 'Nome completo', forgotPassword: 'Password dimenticata?', or: 'oppure', continueWithGoogle: 'Continua con Google', verifyPhoneTitle: 'Verifica il telefono', sendCode: 'Invia codice', verifyCreate: 'Verifica e crea', useAsTitle: 'Voglio usare Luvio come', role_both: 'Tutto in uno', role_customer: 'Cliente', role_worker: 'Lavoratore', role_seller: 'Venditore', backToLogin: 'Torna al login' },
  tabs: { jobs: 'Lavori', market: 'Mercato', post: 'Pubblica', chats: 'Chat', profile: 'Profilo' },
  home: { setYourCity: 'Scegli la città', noJobs: 'Nessun lavoro nelle vicinanze', postAJob: 'Pubblica un lavoro' },
  market: { title: 'Mercato di quartiere', subtitle: 'Compra, vendi o regala', forSale: 'In vendita', freeStuff: 'Gratis', empty: 'Nulla pubblicato', postAnItem: 'Pubblica articolo' },
  post: { chooserTitle: 'Cosa vuoi pubblicare?', postJob: 'Pubblica lavoro', postItem: 'Vendi o regala un oggetto' },
  profile: { activity: 'Attività', myJobs: 'I miei lavori', myListings: 'I miei annunci', notifications: 'Notifiche', logout: 'Esci', language: 'Lingua' },
  chats: { title: 'Chat', empty: 'Nessuna conversazione', typeMessage: 'Scrivi un messaggio' },
  language: { title: 'Lingua', chooseSub: 'Scegli la lingua' },
};

export const ar: DeepPartial<Dict> = {
  common: { ok: 'حسنًا', cancel: 'إلغاء', save: 'حفظ', delete: 'حذف', edit: 'تعديل', back: 'رجوع', next: 'التالي', continue: 'متابعة', submit: 'إرسال', close: 'إغلاق', loading: 'جارٍ التحميل…', search: 'بحث', all: 'الكل', free: 'مجاني', verified: 'موثّق', verify: 'تحقّق', required: 'يرجى ملء جميع الحقول المطلوبة' },
  brand: { name: 'لوفيو', tagline: 'اعثر على مساعدة قريبة أو اكسب من أعمال محلية', join: 'انضم إلى Luvio' },
  auth: { welcomeBack: 'مرحبًا بعودتك', login: 'تسجيل الدخول', signup: 'إنشاء حساب', createAccount: 'إنشاء حساب', emailOrPhone: 'البريد الإلكتروني أو الهاتف', email: 'البريد الإلكتروني', phone: 'رقم الهاتف', password: 'كلمة المرور', fullName: 'الاسم الكامل', forgotPassword: 'نسيت كلمة المرور؟', or: 'أو', continueWithGoogle: 'المتابعة بجوجل', verifyPhoneTitle: 'تحقّق من رقم هاتفك', sendCode: 'إرسال الرمز', verifyCreate: 'تحقّق وأنشئ الحساب', useAsTitle: 'أريد استخدام Luvio كـ', role_both: 'الكل في واحد', role_customer: 'عميل', role_worker: 'عامل', role_seller: 'بائع', backToLogin: 'العودة لتسجيل الدخول' },
  tabs: { jobs: 'أعمال', market: 'السوق', post: 'نشر', chats: 'محادثات', profile: 'حسابي' },
  home: { setYourCity: 'اختر مدينتك', noJobs: 'لا توجد أعمال قريبة بعد', postAJob: 'انشر عملًا' },
  market: { title: 'سوق المجتمع', subtitle: 'اشترِ أو بِع أو اهدِ في حيّك', forSale: 'للبيع', freeStuff: 'مجاني', empty: 'لا توجد إعلانات بعد', postAnItem: 'أضف منتجًا' },
  post: { chooserTitle: 'ماذا تريد أن تنشر؟', postJob: 'انشر عملًا', postItem: 'بِع أو اهدِ منتجًا' },
  profile: { activity: 'النشاط', myJobs: 'أعمالي', myListings: 'إعلاناتي', notifications: 'الإشعارات', logout: 'تسجيل الخروج', language: 'اللغة' },
  chats: { title: 'محادثات', empty: 'لا توجد محادثات بعد', typeMessage: 'اكتب رسالة' },
  language: { title: 'اللغة', chooseSub: 'اختر لغتك المفضّلة' },
};

export const zh: DeepPartial<Dict> = {
  common: { ok: '确定', cancel: '取消', save: '保存', delete: '删除', edit: '编辑', back: '返回', next: '下一步', continue: '继续', submit: '提交', close: '关闭', loading: '加载中…', search: '搜索', all: '全部', free: '免费', verified: '已认证', verify: '认证', required: '请填写所有必填项' },
  brand: { name: 'Luvio', tagline: '找到附近帮助或通过本地工作赚钱', join: '加入 Luvio' },
  auth: { welcomeBack: '欢迎回来', login: '登录', signup: '注册', createAccount: '创建账户', emailOrPhone: '邮箱或手机', email: '邮箱', phone: '手机号', password: '密码', fullName: '姓名', forgotPassword: '忘记密码？', or: '或', continueWithGoogle: '使用 Google 继续', verifyPhoneTitle: '验证手机号', sendCode: '发送验证码', verifyCreate: '验证并创建账户', useAsTitle: '我想将 Luvio 用作', role_both: '一站式', role_customer: '客户', role_worker: '工人', role_seller: '卖家', backToLogin: '返回登录' },
  tabs: { jobs: '工作', market: '市场', post: '发布', chats: '聊天', profile: '我的' },
  home: { setYourCity: '设置城市', noJobs: '附近还没有工作', postAJob: '发布工作' },
  market: { title: '社区市场', subtitle: '在附近买卖或赠送', forSale: '在售', freeStuff: '免费', empty: '暂无商品', postAnItem: '发布商品' },
  post: { chooserTitle: '想发布什么？', postJob: '发布工作', postItem: '出售或赠送物品' },
  profile: { activity: '活动', myJobs: '我的工作', myListings: '我的商品', notifications: '通知', logout: '退出', language: '语言' },
  chats: { title: '聊天', empty: '还没有会话', typeMessage: '输入消息' },
  language: { title: '语言', chooseSub: '选择你偏好的语言' },
};

export const hi: DeepPartial<Dict> = {
  common: { ok: 'ठीक है', cancel: 'रद्द', save: 'सहेजें', delete: 'हटाएँ', edit: 'संपादित करें', back: 'वापस', next: 'आगे', continue: 'जारी रखें', submit: 'सबमिट', close: 'बंद करें', loading: 'लोड हो रहा है…', search: 'खोजें', all: 'सभी', free: 'मुफ़्त', verified: 'सत्यापित', verify: 'सत्यापित करें', required: 'कृपया सभी फ़ील्ड भरें' },
  brand: { name: 'Luvio', tagline: 'पास मदद पाएँ या स्थानीय काम से कमाएँ', join: 'Luvio से जुड़ें' },
  auth: { welcomeBack: 'फिर से स्वागत है', login: 'लॉगिन', signup: 'साइन अप', createAccount: 'खाता बनाएँ', emailOrPhone: 'ईमेल या फ़ोन', email: 'ईमेल', phone: 'फ़ोन नंबर', password: 'पासवर्ड', fullName: 'पूरा नाम', forgotPassword: 'पासवर्ड भूल गए?', or: 'या', continueWithGoogle: 'Google से जारी रखें', verifyPhoneTitle: 'फ़ोन सत्यापित करें', sendCode: 'कोड भेजें', verifyCreate: 'सत्यापित करें और खाता बनाएँ', useAsTitle: 'मैं Luvio का उपयोग करूँगा', role_both: 'सब-कुछ', role_customer: 'ग्राहक', role_worker: 'वर्कर', role_seller: 'विक्रेता', backToLogin: 'लॉगिन पर वापस' },
  tabs: { jobs: 'काम', market: 'मार्केट', post: 'पोस्ट', chats: 'चैट्स', profile: 'प्रोफ़ाइल' },
  home: { setYourCity: 'शहर चुनें', noJobs: 'पास कोई काम नहीं मिला', postAJob: 'काम पोस्ट करें' },
  market: { title: 'लोकल मार्केट', subtitle: 'खरीदें, बेचें या मुफ़्त दें', forSale: 'बिक्री के लिए', freeStuff: 'मुफ़्त', empty: 'कुछ भी पोस्ट नहीं', postAnItem: 'आइटम पोस्ट करें' },
  post: { chooserTitle: 'क्या पोस्ट करना है?', postJob: 'काम पोस्ट करें', postItem: 'आइटम बेचें या दें' },
  profile: { activity: 'गतिविधि', myJobs: 'मेरे काम', myListings: 'मेरे आइटम', notifications: 'सूचनाएँ', logout: 'लॉग आउट', language: 'भाषा' },
  chats: { title: 'चैट्स', empty: 'कोई बातचीत नहीं', typeMessage: 'संदेश लिखें' },
  language: { title: 'भाषा', chooseSub: 'अपनी भाषा चुनें' },
};

export const tr: DeepPartial<Dict> = {
  common: { ok: 'Tamam', cancel: 'İptal', save: 'Kaydet', delete: 'Sil', edit: 'Düzenle', back: 'Geri', next: 'İleri', continue: 'Devam', submit: 'Gönder', close: 'Kapat', loading: 'Yükleniyor…', search: 'Ara', all: 'Tümü', free: 'ÜCRETSİZ', verified: 'Doğrulandı', verify: 'Doğrula', required: 'Lütfen tüm alanları doldurun' },
  brand: { name: 'Luvio', tagline: 'Yakında yardım bul veya yerel işlerden kazan', join: 'Luvio\u2019ya katıl' },
  auth: { welcomeBack: 'Tekrar hoş geldin', login: 'Giriş yap', signup: 'Kayıt ol', createAccount: 'Hesap oluştur', emailOrPhone: 'E-posta veya telefon', email: 'E-posta', phone: 'Telefon numarası', password: 'Şifre', fullName: 'Ad Soyad', forgotPassword: 'Şifreni mi unuttun?', or: 'veya', continueWithGoogle: 'Google ile devam et', verifyPhoneTitle: 'Telefonunu doğrula', sendCode: 'Kod gönder', verifyCreate: 'Doğrula ve oluştur', useAsTitle: 'Luvio\u2019yu şu şekilde kullanmak istiyorum', role_both: 'Hepsi bir arada', role_customer: 'Müşteri', role_worker: 'Çalışan', role_seller: 'Satıcı', backToLogin: 'Girişe dön' },
  tabs: { jobs: 'İşler', market: 'Pazar', post: 'Yayınla', chats: 'Sohbetler', profile: 'Profil' },
  home: { setYourCity: 'Şehir seç', noJobs: 'Yakında iş yok', postAJob: 'İş yayınla' },
  market: { title: 'Topluluk Pazarı', subtitle: 'Yakında al, sat veya ver', forSale: 'Satılık', freeStuff: 'Bedava', empty: 'Henüz ilan yok', postAnItem: 'Ürün yayınla' },
  post: { chooserTitle: 'Ne yayınlamak istiyorsun?', postJob: 'İş yayınla', postItem: 'Ürün sat veya ver' },
  profile: { activity: 'Aktivite', myJobs: 'İşlerim', myListings: 'İlanlarım', notifications: 'Bildirimler', logout: 'Çıkış', language: 'Dil' },
  chats: { title: 'Sohbetler', empty: 'Henüz sohbet yok', typeMessage: 'Mesaj yaz' },
  language: { title: 'Dil', chooseSub: 'Tercih ettiğin dili seç' },
};

export const ru: DeepPartial<Dict> = {
  common: { ok: 'OK', cancel: 'Отмена', save: 'Сохранить', delete: 'Удалить', edit: 'Изменить', back: 'Назад', next: 'Далее', continue: 'Продолжить', submit: 'Отправить', close: 'Закрыть', loading: 'Загрузка…', search: 'Поиск', all: 'Все', free: 'БЕСПЛАТНО', verified: 'Подтверждено', verify: 'Подтвердить', required: 'Заполните все поля' },
  brand: { name: 'Luvio', tagline: 'Найди помощь рядом или зарабатывай на локальных задачах', join: 'Присоединиться к Luvio' },
  auth: { welcomeBack: 'С возвращением', login: 'Войти', signup: 'Регистрация', createAccount: 'Создать аккаунт', emailOrPhone: 'Email или телефон', email: 'Email', phone: 'Телефон', password: 'Пароль', fullName: 'Полное имя', forgotPassword: 'Забыли пароль?', or: 'или', continueWithGoogle: 'Продолжить с Google', verifyPhoneTitle: 'Подтвердите телефон', sendCode: 'Отправить код', verifyCreate: 'Проверить и создать', useAsTitle: 'Я хочу использовать Luvio как', role_both: 'Всё в одном', role_customer: 'Клиент', role_worker: 'Работник', role_seller: 'Продавец', backToLogin: 'К входу' },
  tabs: { jobs: 'Работа', market: 'Рынок', post: 'Опубликовать', chats: 'Чаты', profile: 'Профиль' },
  home: { setYourCity: 'Выберите город', noJobs: 'Рядом пока нет работ', postAJob: 'Опубликовать задачу' },
  market: { title: 'Местный рынок', subtitle: 'Покупай, продавай или отдавай', forSale: 'Продаётся', freeStuff: 'Бесплатно', empty: 'Пока пусто', postAnItem: 'Разместить товар' },
  post: { chooserTitle: 'Что вы хотите опубликовать?', postJob: 'Опубликовать задачу', postItem: 'Продать или отдать вещь' },
  profile: { activity: 'Активность', myJobs: 'Мои задачи', myListings: 'Мои объявления', notifications: 'Уведомления', logout: 'Выйти', language: 'Язык' },
  chats: { title: 'Чаты', empty: 'Ещё нет переписки', typeMessage: 'Написать сообщение' },
  language: { title: 'Язык', chooseSub: 'Выберите язык' },
};

export const ja: DeepPartial<Dict> = {
  common: { ok: 'OK', cancel: 'キャンセル', save: '保存', delete: '削除', edit: '編集', back: '戻る', next: '次へ', continue: '続ける', submit: '送信', close: '閉じる', loading: '読み込み中…', search: '検索', all: 'すべて', free: '無料', verified: '認証済み', verify: '認証', required: 'すべての項目を入力してください' },
  brand: { name: 'Luvio', tagline: '近くの助けを見つけたり、地元の仕事で稼ごう', join: 'Luvio に参加' },
  auth: { welcomeBack: 'おかえりなさい', login: 'ログイン', signup: 'サインアップ', createAccount: 'アカウント作成', emailOrPhone: 'メールまたは電話', email: 'メール', phone: '電話番号', password: 'パスワード', fullName: '氏名', forgotPassword: 'パスワードをお忘れですか？', or: 'または', continueWithGoogle: 'Google で続行', verifyPhoneTitle: '電話番号を確認', sendCode: 'コードを送信', verifyCreate: '確認して作成', useAsTitle: 'Luvio を次のように使いたい', role_both: 'オールインワン', role_customer: 'お客様', role_worker: 'ワーカー', role_seller: '出品者', backToLogin: 'ログインに戻る' },
  tabs: { jobs: '仕事', market: 'マーケット', post: '投稿', chats: 'チャット', profile: 'プロフィール' },
  home: { setYourCity: '都市を選択', noJobs: '近くに仕事はありません', postAJob: '仕事を投稿' },
  market: { title: 'コミュニティマーケット', subtitle: '売買・譲渡', forSale: '販売中', freeStuff: '無料', empty: 'まだ何もありません', postAnItem: '商品を投稿' },
  post: { chooserTitle: '何を投稿しますか？', postJob: '仕事を投稿', postItem: '売る・譲る' },
  profile: { activity: 'アクティビティ', myJobs: '自分の仕事', myListings: '出品一覧', notifications: '通知', logout: 'ログアウト', language: '言語' },
  chats: { title: 'チャット', empty: 'まだ会話はありません', typeMessage: 'メッセージを入力' },
  language: { title: '言語', chooseSub: '言語を選択' },
};

export const bn: DeepPartial<Dict> = {
  common: { ok: 'ঠিক আছে', cancel: 'বাতিল', save: 'সেভ', delete: 'মুছুন', edit: 'সম্পাদনা', back: 'ফিরে যান', next: 'পরবর্তী', continue: 'চালিয়ে যান', submit: 'জমা দিন', close: 'বন্ধ', loading: 'লোড হচ্ছে…', search: 'অনুসন্ধান', all: 'সব', free: 'ফ্রি', verified: 'যাচাইকৃত', verify: 'যাচাই করুন', required: 'সব প্রয়োজনীয় ঘর পূরণ করুন' },
  brand: { name: 'লুভিও', tagline: 'কাছাকাছি সাহায্য খুঁজুন বা স্থানীয় কাজ থেকে আয় করুন', join: 'লুভিওতে যোগ দিন' },
  auth: { welcomeBack: 'স্বাগতম আবার', login: 'লগ ইন', signup: 'নিবন্ধন', createAccount: 'অ্যাকাউন্ট তৈরি করুন', emailOrPhone: 'ইমেইল বা ফোন', email: 'ইমেইল', phone: 'ফোন নম্বর', password: 'পাসওয়ার্ড', fullName: 'পুরো নাম', forgotPassword: 'পাসওয়ার্ড ভুলে গেছেন?', or: 'অথবা', continueWithGoogle: 'গুগল দিয়ে চালিয়ে যান', verifyPhoneTitle: 'ফোন নম্বর যাচাই করুন', sendCode: 'কোড পাঠান', verifyCreate: 'যাচাই ও তৈরি', useAsTitle: 'আমি লুভিও ব্যবহার করতে চাই', role_both: 'একের ভিতর সব', role_customer: 'গ্রাহক', role_worker: 'কর্মী', role_seller: 'বিক্রেতা', backToLogin: 'লগইনে ফিরে যান' },
  tabs: { jobs: 'কাজ', market: 'বাজার', post: 'পোস্ট', chats: 'চ্যাট', profile: 'প্রোফাইল' },
  home: { setYourCity: 'আপনার শহর নির্বাচন করুন', noJobs: 'কাছাকাছি কোনো কাজ নেই', postAJob: 'একটি কাজ পোস্ট করুন' },
  market: { title: 'কমিউনিটি মার্কেট', subtitle: 'কিনুন, বিক্রি করুন বা বিনামূল্যে দিন', forSale: 'বিক্রয়ের জন্য', freeStuff: 'বিনামূল্যে', empty: 'এখনও কোনো তালিকা নেই', postAnItem: 'একটি আইটেম পোস্ট করুন' },
  post: { chooserTitle: 'আপনি কি পোস্ট করতে চান?', postJob: 'একটি কাজ পোস্ট করুন', postItem: 'একটি আইটেম বিক্রি বা দিন' },
  profile: { activity: 'কার্যকলাপ', myJobs: 'আমার কাজ', myListings: 'আমার তালিকা', notifications: 'বিজ্ঞপ্তি', logout: 'লগ আউট', language: 'ভাষা' },
  chats: { title: 'চ্যাট', empty: 'এখনও কোনো কথোপকথন নেই', typeMessage: 'একটি বার্তা টাইপ করুন' },
  language: { title: 'ভাষা', chooseSub: 'আপনার পছন্দের ভাষা বেছে নিন' },
};

// ---- Deep-screen translations added for remaining languages ----
// Each object is merged over the existing language dictionaries below.

Object.assign(pt, {
  job: { details: 'Detalhes do trabalho', offers: 'Ofertas ({n})', noOffers: 'Sem ofertas ainda', sendOffer: 'Enviar oferta', updateOffer: 'Atualizar oferta', chat: 'Chat', hire: 'Contratar', hired: 'CONTRATADO', markComplete: 'Marcar concluído', leaveReview: 'Deixar avaliação', reviewCustomer: 'Avaliar cliente', hiredChatCustomer: 'Chat com cliente', waitingForOffers: 'Aguardando ofertas...', jobIs: 'Este trabalho está {status}.' },
  listing: { item: 'Item', markSold: 'Marcar vendido', contactSeller: 'Contatar vendedor', unavailable: 'Este item não está mais disponível.' },
  myJobs: { title: 'Meus trabalhos', posted: 'Publicados', bidded: 'Ofertas', history: 'Histórico', emptyPosted: 'Sem trabalhos ativos', emptyBidded: 'Sem ofertas ativas', emptyHistory: 'Sem concluídos', emptyPostedSub: 'Publique seu primeiro trabalho.', emptyBiddedSub: 'Explore e envie sua primeira oferta.', emptyHistorySub: 'Trabalhos concluídos aparecerão aqui.' },
  chats: { ...(pt.chats || {}), sayHi: 'Diga oi para começar', viewJob: 'Ver trabalho' },
  post: { ...(pt.post || {}), description: 'Descrição', photos: 'Fotos' },
});

Object.assign(it, {
  job: { details: 'Dettagli lavoro', offers: 'Offerte ({n})', noOffers: 'Nessuna offerta', sendOffer: 'Invia offerta', updateOffer: 'Aggiorna offerta', chat: 'Chat', hire: 'Assumi', hired: 'ASSUNTO', markComplete: 'Segna come completato', leaveReview: 'Lascia una recensione', reviewCustomer: 'Recensisci il cliente', hiredChatCustomer: 'Chat con il cliente', waitingForOffers: 'In attesa di offerte...', jobIs: 'Questo lavoro è {status}.' },
  listing: { item: 'Articolo', markSold: 'Segna venduto', contactSeller: 'Contatta il venditore', unavailable: 'Questo articolo non è più disponibile.' },
  myJobs: { title: 'I miei lavori', posted: 'Pubblicati', bidded: 'Offerte', history: 'Cronologia', emptyPosted: 'Nessun lavoro attivo', emptyBidded: 'Nessuna offerta attiva', emptyHistory: 'Nessun lavoro completato', emptyPostedSub: 'Pubblica il primo lavoro.', emptyBiddedSub: 'Sfoglia e invia la prima offerta.', emptyHistorySub: 'I lavori completati appariranno qui.' },
  chats: { ...(it.chats || {}), sayHi: 'Saluta per iniziare', viewJob: 'Visualizza lavoro' },
  post: { ...(it.post || {}), description: 'Descrizione', photos: 'Foto' },
});

Object.assign(ru, {
  job: { details: 'Детали задачи', offers: 'Предложения ({n})', noOffers: 'Пока нет предложений', sendOffer: 'Отправить предложение', updateOffer: 'Обновить предложение', chat: 'Чат', hire: 'Нанять', hired: 'НАНЯТ', markComplete: 'Отметить как выполнено', leaveReview: 'Оставить отзыв', reviewCustomer: 'Оценить клиента', hiredChatCustomer: 'Чат с клиентом', waitingForOffers: 'Ждём предложений...', jobIs: 'Эта задача {status}.' },
  listing: { item: 'Товар', markSold: 'Отметить продано', contactSeller: 'Связаться с продавцом', unavailable: 'Товар недоступен.' },
  myJobs: { title: 'Мои задачи', posted: 'Опубликовано', bidded: 'Мои ставки', history: 'История', emptyPosted: 'Нет активных задач', emptyBidded: 'Нет активных ставок', emptyHistory: 'Нет завершённых', emptyPostedSub: 'Опубликуйте первую задачу.', emptyBiddedSub: 'Пролистайте и отправьте первую ставку.', emptyHistorySub: 'Завершённые появятся здесь.' },
  chats: { ...(ru.chats || {}), sayHi: 'Поздоровайтесь, чтобы начать', viewJob: 'Открыть задачу' },
  post: { ...(ru.post || {}), description: 'Описание', photos: 'Фото' },
});

Object.assign(tr, {
  job: { details: 'İş detayları', offers: 'Teklifler ({n})', noOffers: 'Henüz teklif yok', sendOffer: 'Teklif gönder', updateOffer: 'Teklifi güncelle', chat: 'Sohbet', hire: 'İşe al', hired: 'İŞE ALINDI', markComplete: 'Tamamlandı olarak işaretle', leaveReview: 'Değerlendirme bırak', reviewCustomer: 'Müşteriyi değerlendir', hiredChatCustomer: 'Müşteri ile sohbet', waitingForOffers: 'Teklifler bekleniyor...', jobIs: 'Bu iş {status}.' },
  listing: { item: 'Ürün', markSold: 'Satıldı olarak işaretle', contactSeller: 'Satıcıyla sohbet', unavailable: 'Bu ürün artık mevcut değil.' },
  myJobs: { title: 'İşlerim', posted: 'Yayınlananlar', bidded: 'Teklifler', history: 'Geçmiş', emptyPosted: 'Aktif iş yok', emptyBidded: 'Aktif teklif yok', emptyHistory: 'Tamamlanmış iş yok', emptyPostedSub: 'İlk işini yayınla.', emptyBiddedSub: 'İşlere göz at ve ilk teklifini gönder.', emptyHistorySub: 'Tamamlananlar burada görünecek.' },
  chats: { ...(tr.chats || {}), sayHi: 'Sohbeti başlatmak için merhaba de', viewJob: 'İşi görüntüle' },
  post: { ...(tr.post || {}), description: 'Açıklama', photos: 'Fotoğraflar' },
});

Object.assign(ar, {
  job: { details: 'تفاصيل العمل', offers: 'العروض ({n})', noOffers: 'لا توجد عروض بعد', sendOffer: 'إرسال عرض', updateOffer: 'تحديث العرض', chat: 'محادثة', hire: 'وظّف', hired: 'مُعيّن', markComplete: 'وضع علامة كمكتمل', leaveReview: 'اترك تقييمًا', reviewCustomer: 'قيّم العميل', hiredChatCustomer: 'محادثة مع العميل', waitingForOffers: 'في انتظار العروض...', jobIs: 'هذا العمل {status}.' },
  listing: { item: 'المنتج', markSold: 'وضع علامة كمباع', contactSeller: 'محادثة البائع', unavailable: 'هذا المنتج لم يعد متاحًا.' },
  myJobs: { title: 'أعمالي', posted: 'المنشور', bidded: 'العروض', history: 'السجل', emptyPosted: 'لا توجد أعمال نشطة', emptyBidded: 'لا توجد عروض نشطة', emptyHistory: 'لا توجد أعمال منجزة', emptyPostedSub: 'انشر أول عمل.', emptyBiddedSub: 'تصفّح وأرسل أول عرض.', emptyHistorySub: 'ستظهر الأعمال المنجزة هنا.' },
  chats: { ...(ar.chats || {}), sayHi: 'قل مرحبًا لبدء المحادثة', viewJob: 'عرض العمل' },
  post: { ...(ar.post || {}), description: 'الوصف', photos: 'صور' },
});

Object.assign(hi, {
  job: { details: 'काम की जानकारी', offers: 'ऑफर्स ({n})', noOffers: 'अभी कोई ऑफर नहीं', sendOffer: 'ऑफर भेजें', updateOffer: 'ऑफर अपडेट करें', chat: 'चैट', hire: 'नियुक्त करें', hired: 'नियुक्त', markComplete: 'पूरा हुआ मार्क करें', leaveReview: 'रिव्यू दें', reviewCustomer: 'ग्राहक को रेट करें', hiredChatCustomer: 'ग्राहक से चैट', waitingForOffers: 'ऑफर्स की प्रतीक्षा…', jobIs: 'यह काम {status} है.' },
  listing: { item: 'आइटम', markSold: 'बिक्री मार्क करें', contactSeller: 'विक्रेता से चैट', unavailable: 'यह आइटम उपलब्ध नहीं है।' },
  myJobs: { title: 'मेरे काम', posted: 'पोस्ट किए', bidded: 'ऑफर दिए', history: 'इतिहास', emptyPosted: 'सक्रिय काम नहीं', emptyBidded: 'सक्रिय ऑफर नहीं', emptyHistory: 'पूरे किए हुए काम नहीं', emptyPostedSub: 'अपना पहला काम पोस्ट करें।', emptyBiddedSub: 'ब्राउज़ करें और पहला ऑफर दें।', emptyHistorySub: 'पूरे हुए काम यहाँ दिखेंगे।' },
  chats: { ...(hi.chats || {}), sayHi: 'शुरू करने के लिए हाय बोलें', viewJob: 'काम देखें' },
  post: { ...(hi.post || {}), description: 'विवरण', photos: 'तस्वीरें' },
});

Object.assign(zh, {
  job: { details: '工作详情', offers: '报价 ({n})', noOffers: '暂无报价', sendOffer: '发送报价', updateOffer: '更新报价', chat: '聊天', hire: '雇佣', hired: '已雇佣', markComplete: '标记为已完成', leaveReview: '发表评价', reviewCustomer: '评价客户', hiredChatCustomer: '与客户聊天', waitingForOffers: '等待报价...', jobIs: '此工作为 {status}。' },
  listing: { item: '商品', markSold: '标记已售', contactSeller: '联系卖家', unavailable: '此商品已不再可用。' },
  myJobs: { title: '我的工作', posted: '已发布', bidded: '已报价', history: '历史', emptyPosted: '暂无活动工作', emptyBidded: '暂无活动报价', emptyHistory: '暂无已完成', emptyPostedSub: '发布你的第一个工作。', emptyBiddedSub: '浏览并发送首个报价。', emptyHistorySub: '已完成的工作将在此显示。' },
  chats: { ...(zh.chats || {}), sayHi: '打个招呼开始聊天', viewJob: '查看工作' },
  post: { ...(zh.post || {}), description: '描述', photos: '照片' },
});

Object.assign(ja, {
  job: { details: '仕事の詳細', offers: 'オファー ({n})', noOffers: 'まだオファーはありません', sendOffer: 'オファーを送信', updateOffer: 'オファーを更新', chat: 'チャット', hire: '採用', hired: '採用済み', markComplete: '完了としてマーク', leaveReview: 'レビューを投稿', reviewCustomer: '顧客を評価', hiredChatCustomer: '顧客とチャット', waitingForOffers: 'オファーを待っています...', jobIs: 'このお仕事は {status} です。' },
  listing: { item: 'アイテム', markSold: '販売済みにする', contactSeller: '出品者と連絡', unavailable: 'この商品はもう利用できません。' },
  myJobs: { title: '自分の仕事', posted: '投稿済み', bidded: 'オファー中', history: '履歴', emptyPosted: 'アクティブな仕事はありません', emptyBidded: 'アクティブなオファーはありません', emptyHistory: '完了した仕事はありません', emptyPostedSub: '最初の仕事を投稿しましょう。', emptyBiddedSub: '仕事を見て最初のオファーを送りましょう。', emptyHistorySub: '完了した仕事はここに表示されます。' },
  chats: { ...(ja.chats || {}), sayHi: 'あいさつして会話を始めよう', viewJob: '仕事を見る' },
  post: { ...(ja.post || {}), description: '説明', photos: '写真' },
});

