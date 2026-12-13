/* Emendas Agroecologia — ligação com o banco. Vazio = modo demonstração (dados fictícios só no navegador).
   Para ligar: URL do projeto Supabase e a chave PUBLISHABLE (nunca a secret/service_role). Troque também o endereço no
   connect-src da política de conteúdo do index.html. */
window.EA_CONFIG = {
  supabaseUrl: 'https://gqamaindgnivmygmsadd.supabase.co',
  supabaseKey: 'sb_publishable_B3ZqzOOyXhTYFnYoRocJSQ_5sW5Y4oC',
  vapidPublica: ''
};
