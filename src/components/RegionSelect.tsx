import { regions } from '../lib/regions'

export interface RegionValue {
  province: string
  city: string
  county: string
}

interface Props {
  value: RegionValue
  onChange: (value: RegionValue) => void
}

/** 省 / 市 / 县 三级联动选择。历史手输数据不在列表里时，会追加为可选项兼容回显。 */
export function RegionSelect({ value, onChange }: Props) {
  const provinceList = regions.some(r => r.name === value.province)
    ? regions
    : value.province ? [{ name: value.province, cities: [] }, ...regions] : regions

  const cities = provinceList.find(r => r.name === value.province)?.cities ?? []
  const cityList = cities.some(c => c.name === value.city)
    ? cities
    : value.city ? [{ name: value.city, counties: [] }, ...cities] : cities

  const counties = cityList.find(c => c.name === value.city)?.counties ?? []
  const countyList = counties.includes(value.county)
    ? counties
    : value.county ? [value.county, ...counties] : counties

  return (
    <div className="grid grid-cols-3 gap-2">
      <select
        className="field px-1 text-sm"
        value={value.province}
        onChange={e => onChange({ province: e.target.value, city: '', county: '' })}
      >
        <option value="">省</option>
        {provinceList.map(r => <option key={r.name} value={r.name}>{r.name}</option>)}
      </select>
      <select
        className="field px-1 text-sm"
        value={value.city}
        disabled={!value.province}
        onChange={e => onChange({ ...value, city: e.target.value, county: '' })}
      >
        <option value="">市</option>
        {cityList.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
      </select>
      <select
        className="field px-1 text-sm"
        value={value.county}
        disabled={!value.city}
        onChange={e => onChange({ ...value, county: e.target.value })}
      >
        <option value="">县/区</option>
        {countyList.map(n => <option key={n} value={n}>{n}</option>)}
      </select>
    </div>
  )
}
