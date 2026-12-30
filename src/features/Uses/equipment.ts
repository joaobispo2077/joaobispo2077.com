export type EquipmentGroup = {
  id: string;
  shortcut: string;
  title: string;
  description: string;
  kind: 'computer' | 'kit';
  items: Array<
    | string
    | {
        name: string;
        href?: string;
        destination: 'collection' | 'product';
      }
  >;
  stores?: Array<{ name: string; href?: string; sponsored?: boolean }>;
};

export const getEquipment = (locale = 'en-us'): EquipmentGroup[] => {
  const pt = locale.toLowerCase() === 'pt-br';

  return [
    {
      id: 'gaming',
      shortcut: pt ? 'Jogos' : 'Gaming',
      title: pt ? 'Para jogar' : 'Gaming machine',
      description: 'Predator Helios 300',
      kind: 'computer',
      items: [
        pt
          ? 'Intel® Core™ i7-11800H 8 núcleos 4,60 GHz'
          : 'Intel® Core™ i7-11800H 8 cores 4.60 GHz',
        'Nvidia® GeForce® RTX 3070 8 GB',
        '16 GB RAM DDR4 3200 MHz (2 x 8 GB)',
        '512 GB SSD PCIe 4.0 NVMe',
        pt
          ? 'Tela 144 Hz 15,6” Full HD (1920 x 1080) 16:9 250 nits 45% NTSC'
          : 'Monitor/Screen 144Hz 15.6” Full HD (1920 x 1080) 16:9 250 nits 45% NTSC',
      ],
      stores: [
        { name: 'Amazon', href: 'https://amzn.to/3ymnEB2', sponsored: true },
      ],
    },
    {
      id: 'work',
      shortcut: pt ? 'Trabalho' : 'Work',
      title: pt ? 'Para trabalhar' : 'Work machine',
      description: pt
        ? 'Macbook Pro (16 polegadas) 2019'
        : 'Macbook Pro (16-inch) 2019',
      kind: 'computer',
      items: [
        pt
          ? 'Intel® Core™ i7 6 núcleos 2,60 GHz'
          : 'Intel® Core™ i7 6 cores 2.60 GHz',
        'AMD Radeon Pro 5300M 4 GB',
        '16 GB RAM DDR4 2666 MHz',
        '512 GB SSD',
        pt
          ? 'Tela 60 Hz 16” quase 4K (3072 x 1920) 16:9 500 nits P3'
          : 'Monitor/Screen 60Hz 16” near 4K (3072 x 1920) 16:9 500 nits P3',
      ],
    },
    {
      id: 'film-kit',
      shortcut: pt ? 'Filmagem' : 'Film kit',
      title: pt ? 'Kit de filmagem' : 'Film kit',
      description: pt
        ? 'Câmera, drone e microfone'
        : 'Camera, Drone and microphone',
      kind: 'kit',
      items: [
        {
          name: 'Sony ZV-10',
          href: 'https://electronics.sony.com/vlog',
          destination: 'collection',
        },
        {
          name: pt ? 'Lente Viltrox 23mm' : 'Viltrox 23mm Lens',
          href: 'https://viltrox.com/collections/aps-c-lenses',
          destination: 'collection',
        },
        {
          name: 'Hollyland Lark M2',
          href: 'https://www.hollyland.com/product/lark-m2',
          destination: 'product',
        },
        {
          name: 'DJI Mini 4 PRO',
          href: 'https://www.dji.com/mini-4-pro',
          destination: 'product',
        },
        {
          name: 'Powerbank Baseus 20w 10K Mhz',
          href: 'https://www.baseus.com/collections/power-banks',
          destination: 'collection',
        },
        {
          name: pt ? 'Bolsa transversal K&F' : 'Sling bag K&F',
          href: 'https://www.kentfaith.com/feature_kf-sling',
          destination: 'collection',
        },
      ],
    },
  ];
};
