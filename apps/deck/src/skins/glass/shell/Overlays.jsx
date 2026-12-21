import { useAutoSwitch } from '../../../app/events.js';
import { Button, Tile } from '../ui/index.js';

// The banner that arrives over any page when something needs the user, counting down before it switches
export function Overlays() {
  const { banner, stay, go } = useAutoSwitch();
  return (
    <div className={`banner ${banner ? 'show' : ''}`}>
      {banner && (
        <>
          <Tile icon={banner.icon} tone="a2" />
          <div className="t">
            <div className="ellip">{banner.title}</div>
            <small>
              {banner.manual ? (
                banner.detail
              ) : (
                <>
                  Switching in <b className="num">{banner.left}</b> s
                </>
              )}
            </small>
          </div>
          <Button small onClick={stay}>
            {banner.manual ? 'Dismiss' : 'Stay'}
          </Button>
          <Button small variant="acc" onClick={go}>
            {banner.manual ? 'Open' : 'Go now'}
          </Button>
        </>
      )}
    </div>
  );
}
