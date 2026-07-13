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
  },
  profile: { activity: 'Actividad', myJobs: 'Mis trabajos', myListings: 'Mis anuncios', notifications: 'Notificaciones', logout: 'Cerrar sesión', language: 'Idioma', settings: 'Ajustes', reviews: 'Reseñas', skills: 'Habilidades' },
  chats: { title: 'Chats', empty: 'Aún no hay conversaciones', typeMessage: 'Escribe un mensaje' },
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
  post: { chooserTitle: 'Que voulez-vous publier\u00A0?', postJob: 'Publier un job', postItem: 'Vendre ou donner un article', tip: 'Publier est gratuit.', submitJob: 'Publier', postForSale: 'Publier à vendre', postAsFree: 'Publier gratuit' },
  profile: { activity: 'Activité', myJobs: 'Mes jobs', myListings: 'Mes annonces', notifications: 'Notifications', logout: 'Se déconnecter', language: 'Langue', settings: 'Paramètres', reviews: 'Avis', skills: 'Compétences' },
  chats: { title: 'Chats', empty: 'Aucune conversation', typeMessage: 'Écrire un message' },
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
  post: { chooserTitle: 'Was möchtest du posten?', postJob: 'Job posten', postItem: 'Artikel verkaufen/verschenken', tip: 'Posten ist kostenlos.', submitJob: 'Job posten', postForSale: 'Zum Verkauf posten', postAsFree: 'Gratis posten' },
  profile: { activity: 'Aktivität', myJobs: 'Meine Jobs', myListings: 'Meine Anzeigen', notifications: 'Benachrichtigungen', logout: 'Abmelden', language: 'Sprache', settings: 'Einstellungen', reviews: 'Bewertungen', skills: 'Fähigkeiten' },
  chats: { title: 'Chats', empty: 'Noch keine Unterhaltungen', typeMessage: 'Nachricht schreiben' },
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
