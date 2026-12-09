"""Live Cloud verification. Requires temporary account sessions; never stores credentials in project files."""
import asyncio,json,os,sys,uuid
from datetime import datetime,timezone
from pathlib import Path
import requests
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
RID='11111111-1111-4111-8111-111111111111'
OTHER='99999999-9999-4999-8999-999999999999'
FOREIGN_TABLE='99999999-9999-4999-8999-999999999998'
OUT=Path('/tmp/browser/cloud-check')
def token_from_storage(path):
 storage=json.loads(path.read_text())
 for origin in storage.get('origins',[]):
  if origin['origin']!='http://localhost:8080':continue
  for item in origin['localStorage']:
   try:value=json.loads(item['value'])
   except (ValueError,TypeError):continue
   if isinstance(value,dict) and value.get('access_token'):return value['access_token']
 raise RuntimeError('No temporary session found')
def client(token=None):
 s=requests.Session();s.headers.update({'apikey':os.environ['SUPABASE_PUBLISHABLE_KEY'],'Content-Type':'application/json','Prefer':'return=representation'})
 if token:s.headers['Authorization']='Bearer '+token
 return s
BASE=os.environ['SUPABASE_URL'].rstrip('/')+'/rest/v1/'
def call(s,method,path,data=None):return s.request(method,BASE+path,json=data,timeout=30)
def rows(response):
 assert response.ok, f'Unexpected status {response.status_code}'
 return response.json()
def denied(response):assert response.status_code in (400,401,403,409) or (response.ok and response.json()==[]),f'Write was not denied: {response.status_code}'
async def main():
 OUT.mkdir(parents=True,exist_ok=True)
 async with async_playwright() as p:
  browser=await p.chromium.launch()
  ctx=await signed_in_context(browser)
  page=await ctx.new_page();await page.goto('http://localhost:8080/',wait_until='domcontentloaded')
  await expect(page.get_by_role('heading',name='Visão da operação')).to_be_visible(timeout=30000)
  await ctx.storage_state(path=str(OUT/'operator-session.json'))
  await browser.close()
 a=client(token_from_storage(OUT/'admin-session.json'));b=client(token_from_storage(OUT/'operator-session.json'));anon=client()
 results=[];created=json.loads((OUT/'created-records.json').read_text()) if (OUT/'created-records.json').exists() else {}
 def save_created(): (OUT/'created-records.json').write_text(json.dumps(created,indent=2))
 def ok(rule):results.append(rule)
 for entity in ['restaurants','tables','reservations','queue','operational_events','simulations']:
  response=call(anon,'GET',entity+'?select=*');assert not response.ok or response.json()==[];ok(entity+' blocked without login')
 assert rows(call(a,'GET','restaurants?id=eq.'+OTHER))==[]
 assert rows(call(b,'GET','restaurants?id=eq.'+RID))==[];ok('both accounts isolated')
 for entity in ['tables','reservations','queue','operational_events','simulations']:
  assert rows(call(b,'GET',entity+'?restaurant_id=eq.'+RID))==[]
  assert rows(call(a,'GET',entity+'?restaurant_id=eq.'+OTHER))==[]
 ok('all operational reads tenant scoped')
 t=rows(call(a,'GET','tables?id=eq.'+created['table']))[0] if created.get('table') else rows(call(a,'POST','tables',{'restaurant_id':RID,'table_number':901,'capacity':4,'area':'Teste'}))[0];created['table']=t['id'];save_created()
 denied(call(a,'POST','tables',{'restaurant_id':RID,'table_number':901,'capacity':4}));ok('unique table number')
 denied(call(a,'POST','tables',{'restaurant_id':RID,'table_number':902,'capacity':21}));ok('capacity limit 20')
 denied(call(a,'PATCH','tables?id=eq.'+t['id'],{'status':'invalid'}));ok('table status enforced')
 rows(call(a,'PATCH','tables?id=eq.'+t['id'],{'status':'ocupada'}));ok('table update persists')
 denied(call(a,'PATCH','tables?id=eq.'+t['id'],{'restaurant_id':OTHER}));ok('tenant transfer blocked')
 denied(call(a,'POST','tables',{'restaurant_id':OTHER,'table_number':902,'capacity':4}));ok('foreign insert blocked')
 assert rows(call(a,'PATCH','tables?id=eq.'+FOREIGN_TABLE,{'capacity':5}))==[]
 assert rows(call(a,'DELETE','tables?id=eq.'+FOREIGN_TABLE))==[];ok('foreign update and delete blocked')
 r=rows(call(a,'POST','reservations',{'restaurant_id':RID,'customer_name':'Teste Segurança','party_size':2,'reservation_time':datetime.now(timezone.utc).isoformat(),'table_id':t['id']}))[0];created['reservation']=r['id'];save_created()
 denied(call(a,'PATCH','reservations?id=eq.'+r['id'],{'status':'invalid'}));ok('reservation status enforced')
 denied(call(a,'PATCH','reservations?id=eq.'+r['id'],{'table_id':FOREIGN_TABLE}));ok('cross-restaurant table reference blocked')
 rows(call(a,'PATCH','reservations?id=eq.'+r['id'],{'customer_name':'Teste Atualizado'}))
 events_before=rows(call(a,'GET','operational_events?restaurant_id=eq.'+RID))
 event_ids={e['id'] for e in events_before if any(isinstance(e['metadata'].get(k),dict) and e['metadata'][k].get('id') in created.values() for k in ['before','after'])}
 rows(call(a,'DELETE','reservations?id=eq.'+r['id']))
 events_after=rows(call(a,'GET','operational_events?restaurant_id=eq.'+RID))
 assert event_ids.issubset({e['id'] for e in events_after});ok('history survives reservation update and deletion')
 denied(call(a,'DELETE','tables?id=eq.'+t['id']));ok('table with history cannot be deleted')
 q=rows(call(a,'POST','queue',{'restaurant_id':RID,'customer_name':'Teste Fila','party_size':2}))[0];created['queue']=q['id'];save_created()
 denied(call(a,'PATCH','queue?id=eq.'+q['id'],{'status':'invalid'}));ok('queue status enforced')
 rows(call(a,'PATCH','queue?id=eq.'+q['id'],{'status':'atendido'}))
 assert rows(call(a,'GET','queue?id=eq.'+q['id']))[0]['closed_at'];ok('queue close time persists')
 rows(call(a,'DELETE','queue?id=eq.'+q['id']));ok('queue delete')
 sim=rows(call(a,'POST','rpc/run_capacity_simulation',{'rid':RID,'arrivals_per_hour':15,'service_minutes':60,'added_tables':0}));created['simulation']=sim['id'];save_created()
 assert sim['calculated_results']['projected_tables']==21
 assert sim['calculated_results']['occupancy_percent']==71.43
 assert rows(call(a,'GET','simulations?id=eq.'+sim['id']))[0]['created_by']==os.environ.get('TEST_ADMIN_ID','8f88d4ae-69c7-41d8-b7b2-75a2105b5a20');ok('trusted simulation calculation and persistence')
 denied(call(b,'POST','rpc/run_capacity_simulation',{'rid':RID,'arrivals_per_hour':15,'service_minutes':60}));ok('foreign simulation blocked')
 denied(call(a,'POST','simulations',{'restaurant_id':RID,'created_by':str(uuid.uuid4()),'input_parameters':{},'calculated_results':{}}));ok('forged simulation results blocked')
 rows(call(a,'DELETE','simulations?id=eq.'+sim['id']))
 for method in ['PATCH','DELETE']:
  denied(call(a,method,'operational_events?id=eq.'+next(iter(event_ids)),{'event_type':'forged'} if method=='PATCH' else None))
 denied(call(a,'POST','operational_events',{'restaurant_id':RID,'event_type':'forged'}));ok('events append-only for users')
 denied(call(a,'PATCH','restaurant_memberships?restaurant_id=eq.'+RID,{'role':'admin'}));ok('self promotion blocked')
 created['event_ids']=[e['id'] for e in rows(call(a,'GET','operational_events?restaurant_id=eq.'+RID)) if any(isinstance(e['metadata'].get(k),dict) and e['metadata'][k].get('id') in created.values() for k in ['before','after'])]
 (OUT/'created-records.json').write_text(json.dumps(created,indent=2))
 (OUT/'security-results.json').write_text(json.dumps(results,indent=2))
 print('Passed security rules:',len(results));print('\n'.join(results))
if __name__=='__main__':asyncio.run(main())
