import type { ImageSourcePropType } from 'react-native';
type PhotoKey = 'football' | 'football-day' | 'beach' | 'volleyball';

export const catalogImages: Record<PhotoKey, ImageSourcePropType> = {
  football: require('../../../../assets/images/catalog/football.jpg'),
  'football-day': require('../../../../assets/images/catalog/football-day.jpg'),
  beach: require('../../../../assets/images/catalog/beach-tennis.jpg'),
  volleyball: require('../../../../assets/images/catalog/volleyball.jpg'),
};
