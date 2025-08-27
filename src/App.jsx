import React, { useEffect, useMemo, useRef, useState } from 'react'

export default function WeatherApp() {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [loadingWeather, setLoadingWeather] = useState(false)
  const [error, setError] = useState('')
  const [unit, setUnit] = useState('c')
  const [place, setPlace] = useState(null)
  const [weather, setWeather] = useState(null)
  const abortRef = useRef(null)

  const weatherCodeMap = useMemo(() => ({
    0:{label:'快晴',emoji:'☀️'},1:{label:'晴れ',emoji:'🌤️'},2:{label:'くもりがち',emoji:'⛅'},3:{label:'くもり',emoji:'☁️'},61:{label:'雨(弱)',emoji:'🌧️'},63:{label:'雨(中)',emoji:'🌧️'},65:{label:'雨(強)',emoji:'🌧️'},71:{label:'雪(弱)',emoji:'🌨️'},73:{label:'雪(中)',emoji:'🌨️'},75:{label:'雪(強)',emoji:'❄️'},95:{label:'雷雨',emoji:'⛈️'}
  }),[])
  function codeToInfo(c){return weatherCodeMap[c]||{label:'不明',emoji:'🌡️'}}
  function round(n){return Math.round(n)}

  async function searchPlaces(name){
    if(!name)return setSuggestions([])
    try{
      const url=new URL('https://geocoding-api.open-meteo.com/v1/search');url.searchParams.set('name',name);url.searchParams.set('language','ja');url.searchParams.set('count','5')
      const res=await fetch(url);const j=await res.json();setSuggestions(j.results||[])
    }catch(e){setError(e.message)}
  }

  async function fetchWeather(lat,lon,tz){
    setLoadingWeather(true)
    try{
      abortRef.current?.abort?.();const ctrl=new AbortController();abortRef.current=ctrl
      const url=new URL('https://api.open-meteo.com/v1/forecast')
      url.searchParams.set('latitude',lat);url.searchParams.set('longitude',lon);url.searchParams.set('timezone',tz||'auto');url.searchParams.set('current_weather','true');url.searchParams.set('daily','weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max')
      url.searchParams.set('temperature_unit',unit==='c'?'celsius':'fahrenheit')
      const res=await fetch(url,{signal:ctrl.signal});const j=await res.json();setWeather(j)
    } catch (e) {
      if (e.name !== 'AbortError' && e.code !== 20) {
        setError(e.message || '天気取得エラーが発生しました');
      }
    } finally {
      setLoadingWeather(false);
    }

  }

  useEffect(()=>{(async()=>{try{const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?name=東京&language=ja&count=1');const j=await r.json();if(j.results?.[0])setPlace(j.results[0])}catch{}})()},[])
  useEffect(()=>{if(place)fetchWeather(place.latitude,place.longitude,place.timezone)},[place,unit])

  const daily=weather?.daily?weather.daily.time.map((t,i)=>({
    date:t,code:weather.daily.weathercode[i],tmax:weather.daily.temperature_2m_max[i],tmin:weather.daily.temperature_2m_min[i],pop:weather.daily.precipitation_probability_max[i]
  })):[]
  const current=weather?.current_weather

  return(<div className="p-4 text-white bg-slate-900 min-h-screen">
    <h1 className="text-2xl font-bold">天気予報</h1>
    <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="都市名" className="text-black px-2"/>
    <button onClick={()=>searchPlaces(query)} className="bg-blue-600 px-2 ml-1">検索</button>
    {suggestions.map((s,i)=><div key={i} onClick={()=>{setPlace(s);setSuggestions([])}} className="cursor-pointer">{s.name}</div>)}
    {error && <div className="text-red-400">{error}</div>}
    {current && <div className="mt-4">{place?.name}: {round(current.temperature)}°{unit==='c'?'C':'F'} {codeToInfo(current.weathercode).emoji}</div>}
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-4">{daily.slice(0,7).map((d,i)=><div key={i} className="bg-slate-700 p-2"><div>{d.date}</div><div>{codeToInfo(d.code).emoji}</div><div>{d.tmax}/{d.tmin}°</div><div>{d.pop}%</div></div>)}</div>
  </div>)
}
