import { Hero } from './Hero.jsx';
import { HeroChips } from './HeroChips.jsx';
import { Weather } from './Weather.jsx';
import { NowPlaying } from './NowPlaying.jsx';
import { SessionsCard } from './SessionsCard.jsx';
import { LaptopCard } from './LaptopCard.jsx';
import { UsageCard } from './UsageCard.jsx';
import './home.css';

export function Home() {
  return (
    <div className="in home">
      <Hero>
        <HeroChips />
      </Hero>
      <Weather />
      <NowPlaying />
      <SessionsCard />
      <LaptopCard />
      <UsageCard />
    </div>
  );
}
