import { Injectable, signal, computed, effect } from '@angular/core';

const STORAGE_KEY = 'pokedex-favoris';

@Injectable({ providedIn: 'root' })
export class FavorisService {
  private _favoris = signal<string[]>(this.lireStockage());

  favoris = this._favoris.asReadonly();
  nombre = computed(() => this._favoris().length);

  constructor() {
    effect(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._favoris()));
    });
  }

  private lireStockage(): string[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  }

  estFavori(name: string): boolean {
    return this._favoris().includes(name);
  }

  basculer(name: string) {
    this._favoris.update(list =>
      list.includes(name) ? list.filter(n => n !== name) : [...list, name]
    );
  }
}
