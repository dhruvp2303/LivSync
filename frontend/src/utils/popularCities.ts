export interface PopularCityDef {
  name: string;
  matchValue: string;
  lat: number;
  lng: number;
}

export const POPULAR_CITIES: PopularCityDef[] = [
  { name: 'Mumbai', matchValue: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { name: 'Delhi-NCR', matchValue: 'Delhi', lat: 28.6139, lng: 77.209 },
  { name: 'Bengaluru', matchValue: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'Hyderabad', matchValue: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { name: 'Chandigarh', matchValue: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { name: 'Ahmedabad', matchValue: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
  { name: 'Pune', matchValue: 'Pune', lat: 18.5204, lng: 73.8567 },
  { name: 'Chennai', matchValue: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { name: 'Kolkata', matchValue: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { name: 'Kochi', matchValue: 'Kochi', lat: 9.9312, lng: 76.2673 },
];
