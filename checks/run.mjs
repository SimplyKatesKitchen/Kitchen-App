import {execFileSync} from 'node:child_process'
for (const test of ['loyalty','kitchen','fulfillment','delivery','payments','notifications','finance','growth','performance','capacity','vault','planning','marketing','affiliates','pages']){
 execFileSync(process.execPath,['--import','tsx','checks/'+test+'.mts'],{stdio:'inherit'})
}
