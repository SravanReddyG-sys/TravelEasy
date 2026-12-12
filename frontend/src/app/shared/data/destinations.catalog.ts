import { Destination } from '../../models/destination.model';

export const DESTINATIONS_CATALOG: Destination[] = [
  {
    id: 'goa',
    name: 'Goa',
    subtitle: 'Beaches, Sun & Fun',
    tags: 'Beaches · Nightlife',
    category: 'Beaches · Nightlife · Adventure',
    description: "Goa is India's premier beach destination, known for its stunning coastline, vibrant nightlife, water sports and Portuguese heritage.",
    image: 'assets/images/goa.png',
    heroImage: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1400&q=80',
    bestTime: 'November to February',
    travelOptions: 'Frequent overnight luxury sleeper buses from Mumbai, Pune, Bangalore & Hyderabad; daily flights to Dabolim and Mopa airports.',
    attractions: [
      { name: 'Baga Beach', category: 'Beach', image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=600&q=80' },
      { name: 'Fort Aguada', category: 'Historical', image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80' },
      { name: 'Calangute Beach', category: 'Beach', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80' },
      { name: 'Dudhsagar Falls', category: 'Nature', image: 'https://images.unsplash.com/photo-1546768292-fb12f6c92568?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'ooty',
    name: 'Ooty',
    subtitle: 'Hills & Nature',
    tags: 'Hills · Nature',
    category: 'Hills · Nature · Scenic',
    description: 'Nestled in the Nilgiri Hills, Ooty is the Queen of Hill Stations, famous for emerald tea estates, mist-covered valleys and colonial charm.',
    image: 'assets/images/ooty.png',
    heroImage: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1400&q=80',
    bestTime: 'October to June',
    travelOptions: 'Overnight Volvo and sleeper buses from Bangalore, Chennai, and Coimbatore; scenic Nilgiri Mountain Railway.',
    attractions: [
      { name: 'Ooty Lake & Boathouse', category: 'Recreation', image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80' },
      { name: 'Doddabetta Peak', category: 'Viewpoint', image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=600&q=80' },
      { name: 'Botanical Gardens', category: 'Nature', image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=600&q=80' },
      { name: 'Pykara Lake & Falls', category: 'Lakes', image: 'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'munnar',
    name: 'Munnar',
    subtitle: 'Green Escapes',
    tags: 'Nature · Adventure',
    category: 'Nature · Adventure · Serenity',
    description: 'A breathtaking hill retreat in Kerala surrounded by rolling tea plantations, mist-clad peaks and wildlife sanctuaries.',
    image: 'assets/images/munnar.png',
    heroImage: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1400&q=80',
    bestTime: 'September to March',
    travelOptions: 'Direct AC buses from Kochi, Bangalore, Madurai and Coimbatore; scenic mountain highways.',
    attractions: [
      { name: 'Eravikulam National Park', category: 'Wildlife', image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80' },
      { name: 'Mattupetty Dam', category: 'Sightseeing', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80' },
      { name: 'Anamudi Peak', category: 'Trekking', image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=600&q=80' },
      { name: 'Tea Museum', category: 'Heritage', image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'varanasi',
    name: 'Varanasi',
    subtitle: 'Spiritual & Cultural',
    tags: 'Spiritual · Culture',
    category: 'Spiritual · Culture · Heritage',
    description: "One of the world's oldest continually inhabited cities, renowned for its sacred Ghats along the Ganges and mesmerizing evening Ganga Aarti.",
    image: 'assets/images/varanasi.png',
    heroImage: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1400&q=80',
    bestTime: 'November to February',
    travelOptions: 'Direct AC buses from Lucknow, Allahabad, Patna and Delhi; Lal Bahadur Shastri International Airport.',
    attractions: [
      { name: 'Dashashwamedh Ghat', category: 'Spiritual', image: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=600&q=80' },
      { name: 'Kashi Vishwanath Temple', category: 'Pilgrimage', image: 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=600&q=80' },
      { name: 'Assi Ghat', category: 'Culture', image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=600&q=80' },
      { name: 'Sarnath Buddhist Site', category: 'Historical', image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    subtitle: 'City Life & Beyond',
    tags: 'City · Gardens · Tech Hub',
    category: 'City Life · Gardens · Food',
    description: 'Known as the Garden City of India, Bengaluru pairs lush botanical parks and royal palaces with vibrant cafes, craft culture, and major interstate transit links.',
    image: 'assets/images/bengaluru.png',
    heroImage: 'assets/images/bengaluru.png',
    bestTime: 'October to February',
    travelOptions: 'Major southern transit hub with frequent Volvo & sleeper buses to Hyderabad, Chennai, Goa, Ooty, Munnar, and Vijayawada; Kempegowda International Airport.',
    attractions: [
      { name: 'Lalbagh Botanical Garden', category: 'Nature', image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=600&q=80' },
      { name: 'Bangalore Palace', category: 'Heritage', image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80' },
      { name: 'Cubbon Park', category: 'Recreation', image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80' },
      { name: 'Nandi Hills', category: 'Viewpoint', image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'chennai',
    name: 'Chennai',
    subtitle: 'Heritage & Beaches',
    tags: 'Heritage · Beaches · Culture',
    category: 'Heritage · Beaches · Coastal',
    description: 'A coastal metropolis along the Bay of Bengal celebrated for golden urban beaches, centuries-old Dravidian temples, classical music, and South Indian cuisine.',
    image: 'assets/images/chennai.png',
    heroImage: 'assets/images/chennai.png',
    bestTime: 'November to February',
    travelOptions: 'Direct interstate AC and sleeper buses from Bengaluru, Hyderabad, Vijayawada, Puducherry, and Madurai; Chennai Central rail & international airport.',
    attractions: [
      { name: 'Marina Beach', category: 'Beach', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80' },
      { name: 'Kapaleeshwarar Temple', category: 'Heritage', image: 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=600&q=80' },
      { name: 'Fort St. George', category: 'Historical', image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80' },
      { name: 'Mahabalipuram Shore Temple', category: 'Coastal', image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    subtitle: 'History, Pearls & Food',
    tags: 'History · Food',
    category: 'History · Food · Architecture',
    description: 'The City of Pearls blends royal Nizami heritage, majestic fortresses, world-famous Hyderabadi Biryani and modern tech hubs.',
    image: 'assets/images/hyderabad.png',
    heroImage: 'https://images.unsplash.com/photo-1605807923707-c87a256a472c?auto=format&fit=crop&w=1400&q=80',
    bestTime: 'October to March',
    travelOptions: 'Extensive interstate bus connectivity from Vijayawada, Bangalore, Mumbai, Chennai, Pune and Tirupati.',
    attractions: [
      { name: 'Charminar', category: 'Historical', image: 'https://images.unsplash.com/photo-1605807923707-c87a256a472c?auto=format&fit=crop&w=600&q=80' },
      { name: 'Golconda Fort', category: 'Heritage', image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80' },
      { name: 'Hussain Sagar Lake', category: 'Lakes', image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80' },
      { name: 'Chowmahalla Palace', category: 'Palace', image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'alleppey',
    name: 'Alleppey',
    subtitle: 'Backwaters & Serenity',
    tags: 'Backwaters · Relaxation',
    category: 'Backwaters · Relaxation · Nature',
    description: 'Known as the Venice of the East, Alleppey is famous for traditional thatched houseboats gliding along serene palm-fringed canals.',
    image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80',
    heroImage: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1400&q=80',
    bestTime: 'September to March',
    travelOptions: 'Regular luxury buses from Kochi, Trivandrum, Bangalore, and Chennai; peaceful backwater ferry terminals.',
    attractions: [
      { name: 'Vembanad Lake Houseboats', category: 'Backwaters', image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=600&q=80' },
      { name: 'Alappuzha Beach', category: 'Beach', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80' },
      { name: 'Marari Beach', category: 'Relaxation', image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=600&q=80' },
      { name: 'Kuttanad Paddy Fields', category: 'Scenic', image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=600&q=80' }
    ]
  }
];

export const HOME_FEATURED_DESTINATION_IDS: readonly string[] = [
  'goa',
  'ooty',
  'munnar',
  'varanasi',
  'bengaluru',
  'chennai'
];

export const DASHBOARD_FEATURED_DESTINATION_IDS: readonly string[] = [
  'goa',
  'ooty',
  'munnar',
  'varanasi',
  'hyderabad',
  'alleppey'
];

export function getHomeFeaturedDestinations(): Destination[] {
  return HOME_FEATURED_DESTINATION_IDS
    .map(id => DESTINATIONS_CATALOG.find(d => d.id === id))
    .filter((d): d is Destination => !!d);
}

export function getDashboardFeaturedDestinations(): Destination[] {
  return DASHBOARD_FEATURED_DESTINATION_IDS
    .map(id => DESTINATIONS_CATALOG.find(d => d.id === id))
    .filter((d): d is Destination => !!d);
}

export function getDestinationBySlug(slug: string): Destination | undefined {
  if (!slug) return undefined;
  const normalized = slug.trim().toLowerCase();
  return DESTINATIONS_CATALOG.find(
    d => d.id.toLowerCase() === normalized || d.name.toLowerCase() === normalized
  );
}
