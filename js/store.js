(function (global) {
  const STORAGE_KEY = 'mundo_magico_store_v4';

  const BRAND_INFO = {
    name: 'Mundo Mágico',
    subtitle: 'Personalizados, Laser e Impressão 3D',
    instagram: 'mund_magicop',
    instagramUrl: 'https://instagram.com/mund_magicop',
    whatsappDisplay: '(31) 98438-2810',
    whatsappNumber: '5531984382810',
    city: 'Betim e Região (MG)'
  };

  const CATEGORIES = [
    { id: 'escolar', label: 'Papelaria Escolar' },
    { id: 'cadernos', label: 'Cadernos & Planners' },
    { id: 'copos', label: 'Copos & Xícaras (Laser)' },
    { id: 'lembrancinhas', label: 'Vidrinhos & Lembrancinhas' },
    { id: 'papelaria', label: 'Papelaria Personalizada' },
    { id: 'impressao-3d', label: 'Impressão 3D' }
  ];

  const DEFAULT_PRODUCTS = [
    {
      id: 'prod-chaveiro-copo-3d',
      name: 'Chaveiro Copinho com Nome em Impressão 3D',
      category: 'impressao-3d',
      orderType: 'online',
      price: 12.00,
      priceLabel: 'R$ 12,00',
      imageUrl: 'assets/products/studio_chaveiro_3d.jpg',
      shortDesc: 'Chaveiro personalizado com seu nome e mini copo em impressão 3D. Leve, resistente e ideal para presentear.',
      productionTime: '2 a 4 dias úteis',
      active: true,
      fields: [
        { id: 'nome_chaveiro', label: 'Nome para o chaveiro', type: 'text', placeholder: 'Ex: Michelly M', required: true },
        { id: 'cor_filamento', label: 'Cor principal', type: 'select', options: ['Roxo', 'Rosa', 'Branco', 'Preto', 'Outra'], required: true }
      ]
    },
    {
      id: 'prod-chaveiros-3d-tabela',
      name: 'Chaveiros 3D (Normais, Articuláveis e Personagens)',
      category: 'impressao-3d',
      orderType: 'online',
      price: 10.00,
      priceLabel: 'A partir de R$ 10,00',
      imageUrl: 'assets/products/studio_chaveiro_3d.jpg',
      shortDesc: 'Chaveiros normais (R$ 10), articuláveis como estrela/coração/dinossauro (R$ 11) e personagens (R$ 12).',
      productionTime: '2 a 4 dias úteis',
      active: true,
      fields: [
        { id: 'modelo_3d', label: 'Modelo desejado', type: 'select', options: ['Normal - Copo / iPhone (R$ 10,00)', 'Articulável - Estrela / Coração / Dinossauro (R$ 11,00)', 'Personagem - Pânico / Homem-Aranha / Pernalonga (R$ 12,00)'], required: true }
      ]
    },
    {
      id: 'prod-projeto-3d',
      name: 'Boneco ou Miniatura 3D Sob Medida',
      category: 'impressao-3d',
      orderType: 'quote',
      price: null,
      priceLabel: 'Sob orçamento',
      imageUrl: 'assets/products/foto_04_edited.jpg',
      shortDesc: 'Modelagem e impressão 3D de personagens, mascotes e peças decorativas exclusivas no tamanho ideal.',
      productionTime: 'A combinar',
      active: true,
      fields: [
        { id: 'descricao_3d', label: 'Descreva sua ideia ou referência', type: 'text', placeholder: 'Ex: Boneco 20 cm', required: true }
      ]
    },
    {
      id: 'prod-copo-long-drink',
      name: 'Copo Personalizado Long Drink 350 ml',
      category: 'copos',
      orderType: 'online',
      price: null,
      priceLabel: 'Preço a definir',
      imageUrl: 'assets/products/foto_01.png',
      shortDesc: 'Copo 350 ml com impressão durável e material resistente, personalizado com o tema da sua festa ou evento.',
      productionTime: '3 a 5 dias úteis',
      active: true,
      fields: [
        { id: 'tema_festa', label: 'Tema e texto no copo', type: 'text', placeholder: 'Ex: Rancho 2.0 / Aniversário', required: true },
        { id: 'cor_copo', label: 'Cor do copo', type: 'select', options: ['Branco', 'Rosa', 'Transparente', 'Outra'], required: true }
      ]
    },
    {
      id: 'prod-squeeze-personalizado',
      name: 'Squeeze / Garrafa Personalizada com Nome ou Foto',
      category: 'copos',
      orderType: 'online',
      price: null,
      priceLabel: 'Preço a definir',
      imageUrl: 'assets/products/foto_13.jpg',
      shortDesc: 'Estampa de alta definição em volta completa, perfeita para escola, academia ou presente.',
      productionTime: '2 a 4 dias úteis',
      active: true,
      fields: [
        { id: 'tema_squeeze', label: 'Nome e tema desejado', type: 'text', placeholder: 'Ex: Futebol / Nome do aluno', required: true }
      ]
    },
    {
      id: 'prod-copo-laser',
      name: 'Copo Térmico com Gravação a Laser',
      category: 'copos',
      orderType: 'online',
      price: null,
      priceLabel: 'Preço a definir',
      imageUrl: 'assets/products/studio_copo_laser.jpg',
      shortDesc: 'Gravação permanente feita em máquina a laser. Não descasca e não sai na lavagem.',
      productionTime: '2 a 4 dias úteis',
      active: true,
      fields: [
        { id: 'texto_laser', label: 'Nome, frase ou logotipo para gravação', type: 'text', placeholder: 'Ex: Ana Paula / Logo da empresa', required: true },
        { id: 'cor_copo', label: 'Cor do copo', type: 'select', options: ['Rosa', 'Preto', 'Branco', 'Lilás', 'Consultar disponibilidade'], required: true }
      ]
    },
    {
      id: 'prod-card-bombom',
      name: 'Card com Meia Esfera Acrílica (6,5 cm • Com Bombom)',
      category: 'lembrancinhas',
      orderType: 'online',
      price: null,
      priceLabel: 'Preço a definir',
      imageUrl: 'assets/products/foto_02.jpg',
      shortDesc: 'Lembrancinha elegante para empresas, clientes e datas comemorativas com meia esfera acrílica e bombom.',
      productionTime: '3 a 5 dias úteis',
      active: true,
      fields: [
        { id: 'mensagem_card', label: 'Frase ou logotipo no card', type: 'text', placeholder: 'Ex: Obrigado pela parceria!', required: true }
      ]
    },
    {
      id: 'prod-caixinhas-festa',
      name: 'Caixinhas e Maletinhas Personalizadas com Laço',
      category: 'lembrancinhas',
      orderType: 'online',
      price: null,
      priceLabel: 'Preço a definir',
      imageUrl: 'assets/products/foto_14.png',
      shortDesc: 'Maletinhas, caixas milk e pirâmides em papel especial com laço de cetim e apliques em camadas.',
      productionTime: '5 a 7 dias úteis',
      active: true,
      fields: [
        { id: 'nome_tema', label: 'Nome e tema da festa', type: 'text', placeholder: 'Ex: Maria - Arraiá', required: true },
        { id: 'modelo', label: 'Modelo', type: 'select', options: ['Maletinha', 'Caixa Milk', 'Caixa Pirâmide', 'Kit Misto'], required: true }
      ]
    },
    {
      id: 'prod-caixa-presente-balao',
      name: 'Caixa Presente Personalizada com Balão',
      category: 'lembrancinhas',
      orderType: 'quote',
      price: null,
      priceLabel: 'Sob orçamento',
      imageUrl: 'assets/products/foto_12.png',
      shortDesc: 'Ideal para formaturas, aniversários e datas especiais. Personalizada com nome, foto e balão temático.',
      productionTime: 'A combinar',
      active: true,
      fields: [
        { id: 'nome_presente', label: 'Nome e ocasião', type: 'text', placeholder: 'Ex: Bernardo - Formatura', required: true }
      ]
    },
    {
      id: 'prod-vidrinho-perfume',
      name: 'Vidrinho de Perfume / Aromatizador Personalizado',
      category: 'lembrancinhas',
      orderType: 'online',
      price: null,
      priceLabel: 'Preço a definir',
      imageUrl: 'assets/products/studio_vidrinho.jpg',
      shortDesc: 'Frasco de vidro com rótulo personalizado, laço e acabamento refinado para lembrancinhas.',
      productionTime: '4 a 6 dias úteis',
      active: true,
      fields: [
        { id: 'nome_ocasiao', label: 'Nome e ocasião para o rótulo', type: 'text', placeholder: 'Ex: Batizado da Helena', required: true }
      ]
    },
    {
      id: 'prod-centro-mesa',
      name: 'Centro de Mesa / Caixa Cenário Personalizada',
      category: 'papelaria',
      orderType: 'quote',
      price: null,
      priceLabel: 'Sob orçamento',
      imageUrl: 'assets/products/foto_03_edited.jpg',
      shortDesc: 'Centros de mesa estruturados com o nome do aniversariante e recorte em alta definição.',
      productionTime: 'A combinar',
      active: true,
      fields: [
        { id: 'nome_tema', label: 'Nome e tema', type: 'text', placeholder: 'Ex: Davi - Roblox', required: true }
      ]
    },
    {
      id: 'prod-quadro-fotos',
      name: 'Quadro Personalizado com Fotos e Mensagem',
      category: 'papelaria',
      orderType: 'online',
      price: null,
      priceLabel: 'Preço a definir',
      imageUrl: 'assets/products/foto_09_edited.jpg',
      shortDesc: 'Quadro com moldura, arte exclusiva, fotos e texto dedicado para presentear quem você ama.',
      productionTime: '3 a 5 dias úteis',
      active: true,
      fields: [
        { id: 'titulo_quadro', label: 'Título / Homenagem no quadro', type: 'text', placeholder: 'Ex: O Melhor Pai do Mundo', required: true }
      ]
    },
    {
      id: 'prod-kit-escolar',
      name: 'Kit Volta às Aulas Personalizado',
      category: 'escolar',
      orderType: 'online',
      price: null,
      priceLabel: 'Preço a definir',
      imageUrl: 'assets/products/studio_escolar.jpg',
      shortDesc: 'Etiquetas escolares resistentes, caderno capa dura e identificação completa com o nome e tema do aluno.',
      productionTime: '3 a 5 dias úteis',
      active: true,
      fields: [
        { id: 'nome_aluno', label: 'Nome do aluno(a)', type: 'text', placeholder: 'Ex: Lucas Gabriel', required: true },
        { id: 'tema', label: 'Tema escolhido', type: 'text', placeholder: 'Ex: Futebol, Stitch, Floral', required: true }
      ]
    },
    {
      id: 'prod-caderno-a5',
      name: 'Caderno Capa Dura Wire-o A5',
      category: 'cadernos',
      orderType: 'online',
      price: null,
      priceLabel: 'Preço a definir',
      imageUrl: 'assets/products/studio_caderno.jpg',
      shortDesc: 'Capa laminada de alta durabilidade, espiral wire-o e miolo pautado, pontilhado ou liso.',
      productionTime: '3 a 5 dias úteis',
      active: true,
      fields: [
        { id: 'nome_capa', label: 'Nome para a capa', type: 'text', placeholder: 'Ex: Maria Clara', required: true },
        { id: 'miolo', label: 'Tipo de miolo', type: 'select', options: ['Pautado', 'Pontilhado', 'Sem pauta'], required: true }
      ]
    }
  ];

  const DEFAULT_GALLERY = [
    {
      id: 'gal-1',
      title: 'Kit Caixinhas Branca de Neve',
      category: 'lembrancinhas',
      imageUrl: 'assets/products/foto_15.png',
      caption: 'Caixinhas temáticas com laços de cetim e apliques em camadas.'
    },
    {
      id: 'gal-2',
      title: 'Copos Long Drink 350 ml',
      category: 'copos',
      imageUrl: 'assets/products/foto_01.png',
      caption: 'Impressão durável personalizada para festas e eventos.'
    },
    {
      id: 'gal-3',
      title: 'Chaveiros em Impressão 3D',
      category: 'impressao-3d',
      imageUrl: 'assets/products/foto_05.png',
      caption: 'Chaveiro copinho com nome personalizado em PLA.'
    },
    {
      id: 'gal-4',
      title: 'Bolo Fake & Topo Temático',
      category: 'papelaria',
      imageUrl: 'assets/products/foto_06_edited.jpg',
      caption: 'Decoração de mesa personalizada em papelaria.'
    },
    {
      id: 'gal-5',
      title: 'Quadro Personalizado com Moldura',
      category: 'papelaria',
      imageUrl: 'assets/products/foto_09_edited.jpg',
      caption: 'Arte exclusiva com fotos e mensagem especial.'
    },
    {
      id: 'gal-6',
      title: 'Caixa Presente Formatura',
      category: 'lembrancinhas',
      imageUrl: 'assets/products/foto_12.png',
      caption: 'Caixa personalizada com balão e laço de cetim.'
    }
  ];

  const DEMO_REVIEWS = [
    {
      id: 'rev-1',
      author: 'Avaliação de Exemplo (Betim)',
      rating: 5,
      product: 'Kit Volta às Aulas',
      text: 'Espaço reservado para depoimentos reais de clientes após a publicação.',
      isDemo: true
    },
    {
      id: 'rev-2',
      author: 'Avaliação de Exemplo (Contagem)',
      rating: 5,
      product: 'Copos a Laser',
      text: 'Espaço reservado para avaliações reais sobre acabamento e entrega na região.',
      isDemo: true
    },
    {
      id: 'rev-3',
      author: 'Avaliação de Exemplo (Betim)',
      rating: 5,
      product: 'Chaveiros 3D',
      text: 'Espaço reservado para feedback real de eventos e lembrancinhas.',
      isDemo: true
    }
  ];

  function createInitialState() {
    return {
      products: JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)),
      gallery: JSON.parse(JSON.stringify(DEFAULT_GALLERY)),
      reviews: JSON.parse(JSON.stringify(DEMO_REVIEWS)),
      cart: [],
      orders: [],
      adminPin: '1234'
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = createInitialState();
        saveState(init);
        return init;
      }
      return { ...createInitialState(), ...JSON.parse(raw) };
    } catch (e) {
      return createInitialState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Erro ao salvar estado:', e);
    }
  }

  function resetState() {
    const init = createInitialState();
    saveState(init);
    return init;
  }

  function formatPrice(product) {
    if (product.price !== null && product.price !== undefined && !isNaN(Number(product.price)) && Number(product.price) > 0) {
      return Number(product.price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }
    return product.orderType === 'quote' ? 'Sob orçamento' : (product.priceLabel || 'Preço a definir');
  }

  function getCategoryMeta(catId) {
    return CATEGORIES.find((c) => c.id === catId) || { id: catId, label: catId };
  }

  function buildWhatsAppUrl(message) {
    return `https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  global.MundoMagicoStore = {
    BRAND_INFO,
    CATEGORIES,
    loadState,
    saveState,
    resetState,
    formatPrice,
    getCategoryMeta,
    buildWhatsAppUrl
  };
})(window);
