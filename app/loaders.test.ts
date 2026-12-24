import lectionary1yr from "../data/lsb-1yr.json";
import A from "../data/lsb-3yr-a.json";
import B from "../data/lsb-3yr-b.json";
import C from "../data/lsb-3yr-c.json";
import commemorations from "../data/lsb-commemorations.json";
import daily from "../data/lsb-daily.json";
import festivals from "../data/lsb-festivals.json";
import { ThreeYearKeyLoader } from "../lib/3year/KeyLoader";
import { createLocalDate } from "../lib/date";
import { KeyLoader } from "../lib/KeyLoader";
import { Week } from "../lib/Week";
import { addDays } from "./dateFormatting";
import { getLoader, LECTIONARY_1YR, LECTIONARY_3YR } from "./LectionaryContext";

const shared = { festivals, daily, commemorations };
const FULL_LOADERS = {
  [LECTIONARY_1YR]: new KeyLoader({ lectionary: lectionary1yr, ...shared }),
  [LECTIONARY_3YR]: new ThreeYearKeyLoader({ series: { A, B, C }, ...shared }),
};

// 2028 is a leap year that ends on a Sunday. Together with 2029 and 2030, the
// years use all three series.
describe.each([LECTIONARY_1YR, LECTIONARY_3YR] as const)(
  "getLoader(%s)",
  (type) => {
    it.each([2028, 2029, 2030])(
      "finds the same propers as a search of every dataset in %i",
      (year) => {
        for (
          let date = createLocalDate(year, 1, 1);
          date.getFullYear() === year;
          date = addDays(date, 1)
        ) {
          const week = new Week(date).getWeek();
          expect(getLoader(type).load(date, week)).toEqual(
            FULL_LOADERS[type].load(date, week)
          );
        }
      }
    );
  }
);
