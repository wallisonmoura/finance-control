// The forecast is plain data (strings and numbers), so the UI uses the domain
// shape as is; these aliases keep the UI importing from its own types file.
export type {
  DebtForecast as DebtForecastUi,
  ForecastRow as ForecastRowUi,
  ForecastRowKind as ForecastRowKindUi,
} from '../../../domain/services/build-debt-forecast';
