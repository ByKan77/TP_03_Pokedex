import { Component, inject, input, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap, startWith } from 'rxjs';
import { PokemonApiService } from '../../services/pokemon-api';
import { FavorisService } from '../../services/favoris';
import { typeColor } from '../../utils/pokemon-type-colors';
import { PokemonDetailState } from '../../models/pokemon.model';

@Component({
  selector: 'app-pokemon-detail',
  imports: [RouterLink],
  templateUrl: './pokemon-detail.html',
  styleUrl: './pokemon-detail.scss',
})
export class PokemonDetail {
  private api = inject(PokemonApiService);
  favoris = inject(FavorisService);

  readonly typeColor = typeColor;

  name = input.required<string>();

  etat = toSignal(
    toObservable(this.name).pipe(
      switchMap(n =>
        this.api
          .getByNameState(n)
          .pipe(startWith({ status: 'loading' } satisfies PokemonDetailState))
      )
    ),
    { initialValue: { status: 'loading' } satisfies PokemonDetailState }
  );

  pokemon = computed(() => {
    const e = this.etat();
    return e.status === 'ok' ? e.pokemon : null;
  });

  typePrincipal = computed(() => {
    const p = this.pokemon();
    return p?.types[0]?.type.name ?? 'normal';
  });
}
