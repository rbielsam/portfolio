import useFetch from '../hooks/useFetch.js';
import Snowfall from './Snowfall.jsx';
import Snowflakes from './Snowflakes.jsx';

const EFFECTS = {
  classic: Snowfall,
  christmas: Snowflakes,
};

function SnowEffect() {
  const { data } = useFetch('/profile');
  const Effect = EFFECTS[data?.snow_style];

  return Effect ? <Effect /> : null;
}

export default SnowEffect;
