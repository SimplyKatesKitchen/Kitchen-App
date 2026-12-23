import {execFileSync} from 'node:child_process'
for (const test of ['loyalty','kitchen','fulfillment','payments','notifications','finance','growth','performance','capacity','vault','planning','marketing','pages']){
 execFileSync(process.execPath,['--import','tsx','checks/'+test+'.mts'],{stdio:'inherit'})
}
