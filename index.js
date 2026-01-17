const puppeteer = require("puppeteer");
const fs = require("fs");

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto(
    "https://www.trainhelp.in/railway-station-name-station-code/",
    { waitUntil: "networkidle2" }
  );

  const stationData = {};
  let hasNext = true;

  while (hasNext) {
    await page.waitForSelector("tbody.row-striping.row-hover tr");

    const pageData = await page.evaluate(() => {
      const data = {};
      document
        .querySelectorAll("tbody.row-striping.row-hover tr")
        .forEach(row => {
          const tds = row.querySelectorAll("td");
          if (tds.length === 2) {
            const code = tds[0].innerText.trim();
            const name = tds[1].innerText.trim();
            data[code] = name;
          }
        });
      return data;
    });

    Object.assign(stationData, pageData);

    const nextBtn = await page.$(".dt-paging-button.next");
    if (!nextBtn) break;

    const disabled = await page.evaluate(
      btn => btn.classList.contains("disabled"),
      nextBtn
    );

    if (disabled) {
      hasNext = false;
    } else {
      await Promise.all([
        nextBtn.click(),
        page.waitForFunction(
          () => !document.querySelector(".dt-processing")
        ),
      ]);
    }
  }

  fs.writeFileSync(
    "stations.json",
    JSON.stringify(stationData, null, 2)
  );

  console.log("✅ Stations scraped:", Object.keys(stationData).length);

  await browser.close();
})();
