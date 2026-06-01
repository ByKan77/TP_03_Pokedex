import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  Observable,
  map,
  switchMap,
  from,
  mergeMap,
  catchError,
  of,
  throwError,
  toArray,
} from 'rxjs';
import {
  PokemonListResponse,
  PokemonPreview,
  PokemonDetail,
  PokemonDetailState,
} from '../models/pokemon.model';

@Injectable({ providedIn: 'root' })
export class PokemonApiService {
  private http = inject(HttpClient);
  private baseUrl = 'https://pokeapi.co/api/v2';

  getListPage(offset = 0, limit = 151): Observable<PokemonPreview[]> {
    return this.http
      .get<PokemonListResponse>(`${this.baseUrl}/pokemon?limit=${limit}&offset=${offset}`)
      .pipe(
        map(res => this.mapResultsToPreviews(res.results)),
        switchMap(previews => this.enrichirTypes(previews))
      );
  }

  getByName(name: string): Observable<PokemonDetail> {
    return this.http
      .get<PokemonDetail>(`${this.baseUrl}/pokemon/${name}`)
      .pipe(catchError((err: HttpErrorResponse) => throwError(() => err)));
  }

  getByNameState(name: string): Observable<PokemonDetailState> {
    return this.getByName(name).pipe(
      map(pokemon => ({ status: 'ok' as const, pokemon })),
      catchError((err: HttpErrorResponse) =>
        of(
          err.status === 404
            ? ({ status: 'not-found' as const } satisfies PokemonDetailState)
            : ({ status: 'error' as const } satisfies PokemonDetailState)
        )
      )
    );
  }

  previewFromDetail(detail: PokemonDetail): PokemonPreview {
    return {
      name: detail.name,
      id: detail.id,
      image:
        detail.sprites.other['official-artwork'].front_default ??
        `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${detail.id}.png`,
      primaryType: detail.types[0]?.type.name ?? 'normal',
    };
  }

  private mapResultsToPreviews(
    results: { name: string; url: string }[]
  ): PokemonPreview[] {
    return results.map(p => {
      const id = Number(p.url.split('/').filter(Boolean).pop());
      return {
        name: p.name,
        id,
        image: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,
        primaryType: 'normal',
      };
    });
  }

  private enrichirTypes(previews: PokemonPreview[]): Observable<PokemonPreview[]> {
    if (previews.length === 0) return of([]);

    return from(previews).pipe(
      mergeMap(
        p =>
          this.http.get<PokemonDetail>(`${this.baseUrl}/pokemon/${p.id}`).pipe(
            map(d => ({
              ...p,
              primaryType: d.types[0]?.type.name ?? 'normal',
            })),
            catchError(() => of({ ...p, primaryType: 'normal' }))
          ),
        8
      ),
      toArray()
    );
  }
}
