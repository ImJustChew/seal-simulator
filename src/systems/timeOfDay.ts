import {
  Color3,
  Color4,
  DirectionalLight,
  HemisphericLight,
  PointLight,
  Scene,
  StandardMaterial,
  Vector3,
} from '@babylonjs/core';
import type { Weather } from './economy.ts';

/**
 * Automatic Continuous Day / Night Cycle for Harbor Town!
 * - Advances smoothly through Dawn (06:00) → Morning (09:00) → Afternoon (14:00)
 *   → Golden Sunset (17:30) → Lantern Dusk (19:30) → Starry Harbor Night (22:00).
 * - Automatically illuminates streetlamps, building windows, and lanterns at dusk!
 * - Wraps past 24:00 into the next morning (triggering crop growth & market income!).
 */
export class TimeOfDaySystem {
  /** In-game hours in [0, 24). Starts at sunny 09:30 AM! */
  public hour = 9.5;
  /** Default speed: ~1 in-game hour every 22 real seconds (~8.8 min full day). */
  public hoursPerSecond = 1 / 22;
  public paused = false;

  private readonly sunLight: DirectionalLight;
  private readonly hemiLight: HemisphericLight;
  private readonly scene: Scene;
  private readonly nightLights: PointLight[] = [];
  private readonly windowMats: StandardMaterial[] = [];
  private readonly onNewDay?: () => void;

  constructor(
    scene: Scene,
    sunLight: DirectionalLight,
    hemiLight: HemisphericLight,
    onNewDay?: () => void
  ) {
    this.scene = scene;
    this.sunLight = sunLight;
    this.hemiLight = hemiLight;
    this.onNewDay = onNewDay;
  }

  public registerNightLight(light: PointLight): void {
    this.nightLights.push(light);
  }

  public registerWindowMaterial(mat: StandardMaterial): void {
    this.windowMats.push(mat);
  }

  public setToMorning(): void {
    this.hour = 8.0;
  }

  public formatClock(): string {
    const h24 = Math.floor(this.hour) % 24;
    const mins = Math.floor((this.hour - Math.floor(this.hour)) * 60);
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(mins).padStart(2, '0')} ${suffix}`;
  }

  public getTimeIcon(): string {
    if (this.hour >= 6 && this.hour < 8.5) return '🌅';
    if (this.hour >= 8.5 && this.hour < 17) return '☀️';
    if (this.hour >= 17 && this.hour < 19.5) return '🌇';
    return '🌙';
  }

  public getNightFactor(): number {
    // 0 = bright day, 1 = full lantern evening/night
    if (this.hour >= 8 && this.hour <= 17) return 0;
    if (this.hour > 17 && this.hour < 20) return (this.hour - 17) / 3;
    if (this.hour >= 20 || this.hour <= 5) return 1;
    return 1 - (this.hour - 5) / 3;
  }

  public update(dt: number, weather: Weather, isInterior: boolean): void {
    if (!this.paused) {
      this.hour += dt * this.hoursPerSecond;
      if (this.hour >= 24) {
        this.hour -= 24;
        this.onNewDay?.();
      }
    }

    if (isInterior) {
      this.scene.clearColor = new Color4(0.18, 0.15, 0.13, 1);
      this.scene.fogMode = Scene.FOGMODE_NONE;
      this.sunLight.intensity = 0.36;
      this.sunLight.diffuse = new Color3(1.0, 0.94, 0.85);
      this.hemiLight.intensity = 0.46;
      this.hemiLight.diffuse = new Color3(1.0, 0.96, 0.9);
      this.hemiLight.groundColor = new Color3(0.48, 0.4, 0.34);
      return;
    }

    this.scene.fogMode = Scene.FOGMODE_EXP2;

    // Smooth sun arc across the sky!
    const dayAngle = ((this.hour - 6) / 12) * Math.PI; // 0 at 6am, PI/2 at noon, PI at 6pm
    const sunElev = Math.sin(dayAngle);
    const sunX = -Math.cos(dayAngle) * 60;
    const sunY = Math.max(12, Math.sin(dayAngle) * 65 + 10);
    const sunZ = 28;
    this.sunLight.direction = new Vector3(-sunX, -sunY, -sunZ).normalize();

    const night = this.getNightFactor();
    const sunsetBand = Math.exp(-Math.pow((this.hour - 18.0) / 1.45, 2));
    const dawnBand = Math.exp(-Math.pow((this.hour - 6.8) / 1.3, 2));
    const warmBand = Math.min(1, sunsetBand + dawnBand * 0.85);

    // Sky & fog color interpolation
    const daySky = weather === 'Rain' ? new Color3(0.62, 0.71, 0.79) : new Color3(0.68, 0.87, 0.96);
    const sunsetSky = new Color3(0.96, 0.65, 0.48);
    const nightSky = new Color3(0.11, 0.15, 0.28);

    const sky = Color3.Lerp(daySky, nightSky, night);
    const finalSky = Color3.Lerp(sky, sunsetSky, warmBand * 0.72);

    this.scene.clearColor = new Color4(finalSky.r, finalSky.g, finalSky.b, 1);
    this.scene.fogColor = finalSky;
    this.scene.fogDensity = weather === 'Rain' ? 0.0036 : weather === 'Snow' ? 0.0032 : 0.0011;

    // Sun & hemisphere intensities
    const weatherDim = weather === 'Rain' ? 0.68 : weather === 'Snow' ? 0.82 : 1.0;
    const sunColDay = new Color3(1.0, 0.96, 0.88);
    const sunColWarm = new Color3(1.0, 0.66, 0.38);
    const moonCol = new Color3(0.55, 0.68, 0.95);

    this.sunLight.diffuse = Color3.Lerp(
      Color3.Lerp(sunColDay, sunColWarm, warmBand),
      moonCol,
      night
    );
    this.sunLight.intensity = (0.42 + Math.max(0, sunElev) * 1.05) * weatherDim;

    this.hemiLight.diffuse = Color3.Lerp(new Color3(0.95, 0.98, 1.0), new Color3(0.32, 0.4, 0.62), night);
    this.hemiLight.groundColor = Color3.Lerp(new Color3(0.68, 0.66, 0.56), new Color3(0.18, 0.18, 0.25), night);
    this.hemiLight.intensity = (0.68 - night * 0.32) * (weather === 'Rain' ? 0.88 : 1.0);

    // Automatically glow streetlamps & warm cottage windows as evening arrives!
    const lampStrength = Math.max(0, (night - 0.15) / 0.85);
    for (const light of this.nightLights) {
      light.intensity = lampStrength * 1.45;
    }
    for (const mat of this.windowMats) {
      const e = 0.22 + lampStrength * 0.95;
      mat.emissiveColor = new Color3(1.0 * e, 0.78 * e, 0.42 * e);
    }
  }
}
