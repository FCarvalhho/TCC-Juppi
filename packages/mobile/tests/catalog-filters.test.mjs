import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogSections, filterVenues } from '../src/features/catalog/services/catalogFilters.ts';

const venues = [
  {id:'society',name:'Arena Centro · Society A',neighborhood:'São José',city:'Goiânia',categories:['Futebol society'],pricePerHour:120,availableToday:true,latitude:-16.67,longitude:-49.25},
  {id:'praia',name:'Praia Norte',neighborhood:'Setor Norte',city:'Goiânia',categories:['beach-tennis'],pricePerHour:80,availableToday:false,latitude:-16.70,longitude:-49.20},
  {id:'volei',name:'Ginásio Vila',neighborhood:'Vila Nova',city:'Aparecida',categories:['volei'],pricePerHour:200,availableToday:true,latitude:-16.82,longitude:-49.24},
  {id:'incerta',name:'Quadra Incerta',neighborhood:'Centro',city:'Goiânia',categories:['futebol'],pricePerHour:60,availableToday:true,availabilityUnavailable:true,latitude:-16.68,longitude:-49.26},
];
const criteria = {query:'',neighborhood:'',category:null,availableOnly:false,maxPrice:null,sort:'recommended',location:null,radiusKm:10};
const ids = rows => rows.map(row=>row.id);

test('Hoje nunca acrescenta quadras e mantém destaque mais lista sem duplicação', () => {
  const all = filterVenues(venues, criteria);
  const today = filterVenues(venues, {...criteria,availableOnly:true});
  assert.deepEqual(ids(today), ['society','volei']);
  assert.ok(today.every(venue=>all.includes(venue)));
  for (const rows of [all,today]) {
    const {featured,others}=catalogSections(rows,true);
    assert.equal(featured.length+others.length,rows.length);
    assert.deepEqual(new Set(ids([...featured,...others])).size,rows.length);
  }
});

test('texto, bairro, modalidade e preço podem ser combinados', () => {
  assert.deepEqual(ids(filterVenues(venues,{...criteria,query:'goiania'})),['incerta','society','praia']);
  assert.deepEqual(ids(filterVenues(venues,{...criteria,neighborhood:'sao jose',category:'Futebol society',maxPrice:120})),['society']);
  assert.deepEqual(ids(filterVenues(venues,{...criteria,query:'beach tennis',maxPrice:80})),['praia']);
  assert.deepEqual(ids(filterVenues(venues,{...criteria,category:'volei',maxPrice:120})),[]);
});

test('ordenação por preço e distância respeita filtros e localização', () => {
  assert.deepEqual(ids(filterVenues(venues,{...criteria,sort:'price-low'})),['incerta','praia','society','volei']);
  assert.deepEqual(ids(filterVenues(venues,{...criteria,sort:'price-high'})),['volei','society','praia','incerta']);
  const location={latitude:-16.67,longitude:-49.25};
  assert.deepEqual(ids(filterVenues(venues,{...criteria,location,radiusKm:2,sort:'distance'})),['society','incerta']);
  assert.deepEqual(ids(filterVenues(venues,{...criteria,sort:'distance'})),ids(filterVenues(venues,criteria)));
});
