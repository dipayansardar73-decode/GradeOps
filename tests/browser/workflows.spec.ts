import {test,expect} from '@playwright/test';
import fs from 'node:fs';
const errors:string[]=[];
test.beforeEach(async({page})=>{errors.length=0;page.on('pageerror',e=>errors.push(e.message));await page.goto('./');});
test.afterEach(()=>expect(errors).toEqual([]));
test('synthetic overview, profile station sync and real section geometry',async({page})=>{
 await expect(page.getByRole('heading',{name:'Corridor overview'})).toBeVisible();
 await expect(page.getByText('21 cross-sections')).toBeVisible();
 await expect(page.getByText('Feasible allocation',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Select station 500',exact:true}).first().click();
 await expect(page.getByRole('heading',{name:'Section 0+500',exact:true})).toBeVisible();
 await page.screenshot({path:'docs/screenshots/overview.png',fullPage:true});
 await page.getByRole('button',{name:'Cross-sections',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Cross-section 0+500',exact:true})).toBeVisible();
 await expect(page.getByText('COMPLETE DAYLIGHTED SECTION',{exact:true})).toBeVisible();
});
test('formation change recomputes quantities and scenario comparison',async({page})=>{
 const initial=await page.locator('.metric').first().innerText();
 await page.getByRole('button',{name:'Snapshot scenario',exact:true}).click();
 await page.getByRole('button',{name:'Longitudinal profile',exact:true}).click();
 await page.getByLabel('Vertical shift').fill('1');
 await page.getByRole('button',{name:'Overview',exact:true}).click();
 await expect(page.locator('.metric').first()).not.toHaveText(initial);
 await expect(page.locator('table tbody tr')).toHaveCount(2);
});
test('survey validation rejects malformed input and imports valid CSV',async({page})=>{
 await page.getByRole('button',{name:'Survey & terrain',exact:true}).click();
 let chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Import survey CSV',exact:true}).click();
 await (await chooser).setFiles({name:'invalid.csv',mimeType:'text/csv',buffer:Buffer.from('point_id,chainage_m,offset_m,ground_rl_m,source\nP,0,0,,measured')});
 await expect(page.getByRole('alert')).toContainText('Missing or invalid');
 chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Import survey CSV',exact:true}).click();
 await (await chooser).setFiles('data/synthetic/survey.csv');
 await expect(page.getByRole('status')).toContainText('Loaded survey.csv');
 await page.getByRole('button',{name:'Load synthetic example',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('deterministic synthetic');
});
test('haul constraints, infeasibility and route selection',async({page})=>{
 await page.getByRole('button',{name:'Haul optimisation',exact:true}).click();
 await page.getByText('Source-to-destination allocation matrix · compacted-equivalent m³',{exact:true}).click();
 await expect(page.locator('.allocation-matrix table')).toBeVisible();
 await page.locator('table').first().getByRole('button').first().click();
 await expect(page.locator('.allocation-focus')).toBeVisible();
 await page.getByLabel('Maximum haul').fill('0');
 await expect(page.getByText('Infeasible allocation',{exact:true})).toBeVisible();
 await expect(page.getByText('No savings comparison for infeasible allocations.',{exact:false})).toBeVisible();
 await page.getByLabel('Maximum haul').fill('10');
 await expect(page.getByText('Feasible allocation',{exact:true})).toBeVisible();
});
test('all exports contain scenario quantities and self-contained plots',async({page})=>{
 await page.getByRole('button',{name:'Technical report',exact:true}).click();
 const reportWait=page.waitForEvent('download');await page.getByRole('button',{name:'Download HTML report',exact:true}).click();
 const d=await reportWait;const file=await d.path();const html=fs.readFileSync(file!,'utf8');
 expect(html).toContain('Conservation residual');expect((html.match(/<svg/g)||[]).length).toBe(3);expect(html).toContain('Synthetic corridor');
 const csvWait=page.waitForEvent('download');await page.getByRole('button',{name:'Quantities CSV',exact:true}).click();
 const q=await csvWait;expect(fs.readFileSync((await q.path())!,'utf8')).toContain('cut_bank_m3');
 const jsonWait=page.waitForEvent('download');await page.getByRole('button',{name:'Project JSON',exact:true}).click();
 const j=await jsonWait;expect(JSON.parse(fs.readFileSync((await j.path())!,'utf8')).survey).toHaveLength(861);
});
test('backup reload and persistence',async({page})=>{
 await page.getByRole('button',{name:'Open',exact:true}).click({trial:true});
 const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Open',exact:true}).click();
 await (await chooser).setFiles('data/synthetic/project.json');
 await expect(page.getByRole('status')).toContainText('Loaded project.json');
 await page.reload();await expect(page.getByText('21 cross-sections')).toBeVisible();
});
test('navigation works on mobile without horizontal page overflow',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.reload();
 await page.getByRole('button',{name:'Toggle navigation'}).click();
 await page.getByRole('button',{name:'Earthwork quantities',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Earthwork quantities',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.screenshot({path:'docs/screenshots/mobile.png',fullPage:true});
});
