import { Component, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, switchMap, catchError, of, map } from 'rxjs';
import { PokemonApiService } from '../../services/pokemon-api';
import { PokemonPreview } from '../../models/pokemon.model';
import { typeColor } from '../../utils/pokemon-type-colors';

@Component({
  selector: 'app-pokemon-list',
  imports: [RouterLink],
  templateUrl: './pokemon-list.html',
  styleUrl: './pokemon-list.scss',
})
export class PokemonList {
  private api = inject(PokemonApiService);

  readonly typeColor = typeColor;
  readonly pageSize = 151;

  pokemons = signal<PokemonPreview[]>([]);
  offset = signal(0);
  chargement = signal(true);
  chargementPlus = signal(false);
  peutChargerPlus = signal(true);
  erreurListe = signal<string | null>(null);

  recherche = signal('');

  rechercheDebounced = toSignal(
    toObservable(this.recherche).pipe(debounceTime(300)),
    { initialValue: '' }
  );

  filtres = computed(() => {
    const q = this.rechercheDebounced().toLowerCase().trim();
    if (!q) return this.pokemons();
    return this.pokemons().filter(p => p.name.includes(q));
  });

  rechercheApi = toSignal(
    toObservable(this.rechercheDebounced).pipe(
      switchMap(q => {
        const term = q.toLowerCase().trim();
        if (term.length < 2) return of(null);
        const matchLocal = this.pokemons().some(p => p.name.includes(term));
        if (matchLocal) return of(null);

        return this.api.getByName(term).pipe(
          map(d => this.api.previewFromDetail(d)),
          catchError(() => of(null))
        );
      })
    ),
    { initialValue: null as PokemonPreview | null }
  );

  affichage = computed(() => {
    const locaux = this.filtres();
    if (locaux.length > 0) return locaux;
    const api = this.rechercheApi();
    return api ? [api] : [];
  });

  constructor() {
    this.chargerPage(0);
  }

  onSearch(event: Event) {
    this.recherche.set((event.target as HTMLInputElement).value);
  }

  chargerPlus() {
    if (!this.peutChargerPlus() || this.chargementPlus()) return;
    this.chargerPage(this.offset());
  }

  private chargerPage(offset: number) {
    if (offset === 0) {
      this.chargement.set(true);
      this.erreurListe.set(null);
    } else {
      this.chargementPlus.set(true);
    }

    this.api.getListPage(offset, this.pageSize).subscribe({
      next: items => {
        this.pokemons.update(current => (offset === 0 ? items : [...current, ...items]));
        this.offset.set(offset + items.length);
        this.peutChargerPlus.set(items.length === this.pageSize);
        this.chargement.set(false);
        this.chargementPlus.set(false);
      },
      error: () => {
        this.erreurListe.set('Impossible de charger les Pokémon. Réessaie plus tard.');
        this.chargement.set(false);
        this.chargementPlus.set(false);
      },
    });
  }
}
